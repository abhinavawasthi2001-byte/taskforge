# Phase 8 — Advanced Search, Global Filters & Productivity

## Folder structure

### Backend (`backend/src/`)

```
constants/search.constants.ts          SEARCHABLE_ENTITY_TYPES, FAVORITABLE_ENTITY_TYPES,
                                        PINNABLE_ENTITY_TYPES, RECENT_ITEM_ENTITY_TYPES,
                                        SAVED_SEARCH_VISIBILITIES, SAVED_SEARCH_ENTITY_TYPES
models/savedSearch.model.ts             SavedSearch (also IS a "Saved View" — see below)
models/recentSearch.model.ts            RecentSearch (upserted per distinct query)
models/favorite.model.ts                Favorite (generic, polymorphic)
models/pinnedItem.model.ts              PinnedItem (generic, polymorphic, ordered)
models/recentItem.model.ts              RecentItem ("Recently Viewed" — distinct from RecentSearch)
models/commandHistory.model.ts          CommandHistory (Command Palette action log)
utils/queryLanguage/tokenizer.util.ts   Lexer — IDENT/STRING/NUMBER/OP/AND/OR/NOT/ORDER/BY/ASC/DESC
utils/queryLanguage/ast.types.ts        ComparisonNode/NotNode/LogicalNode/ParsedQuery
utils/queryLanguage/parser.util.ts      Recursive-descent parser → AST
utils/queryLanguage/compiler.util.ts    AST + resolved name→id maps → Mongo {filter, sort}
                                        (pure, synchronous, no DB access — see below)
interfaces/search.interface.ts          SearchXHitDto (one per entity), GlobalSearchResultDto,
                                        AdvancedIssueSearchResultDto, SavedSearchDto,
                                        RecentSearchDto, FavoriteDto, PinnedItemDto, RecentItemDto,
                                        CommandHistoryEntryDto, EntityRouteDto
utils/searchMapper.util.ts              Mongoose doc(s) → DTO, mirrors every other *Mapper.util.ts
repositories/search.repository.ts       Cross-entity regex search — the ONE file allowed to read
                                        across Project/Board/Sprint/Release/User/Comment directly
repositories/savedSearch.repository.ts, recentSearch.repository.ts, favorite.repository.ts,
             pinnedItem.repository.ts, recentItem.repository.ts, commandHistory.repository.ts
services/searchScope.service.ts         Resolves "what can this user actually see" ONCE, reused by
                                         every other Phase 8 service (the permission boundary)
services/entitySummary.service.ts       {entityType, entityId} → {title, subtitle, route} — shared
                                        by favorite/pinnedItem/recentItem services
services/search.service.ts              Global search fan-out + Advanced Issue Search (Query
                                         Language parse → resolve → compile → execute)
services/savedSearch.service.ts, favorite.service.ts, pinnedItem.service.ts,
         recentItem.service.ts, recentSearch.service.ts, commandPalette.service.ts
controllers/search.controller.ts, savedSearch.controller.ts, recentSearch.controller.ts,
            recentItem.controller.ts, commandHistory.controller.ts, favorite.controller.ts,
            pinnedItem.controller.ts
validators/search.validators.ts         Every Zod schema for the above
middlewares/searchAccess.middleware.ts  requireWorkspaceMemberFromQuery/FromBody (flat-route
                                         workspace membership guard — see below)
routes/search.routes.ts                 Mounted at /api/search in routes/index.routes.ts
routes/favorite.routes.ts               Mounted at /api/favorites
routes/pinnedItem.routes.ts             Mounted at /api/pinned
                                        (Version-style: Project.repository/Sprint.repository/
                                        ProjectStatus.repository/etc. each gained ONE new bulk
                                        lookup method — see "Additive-only changes" below)
```

### Frontend (`frontend/src/`)

```
types/search.types.ts                  SearchableEntityType, GlobalSearchResult, SavedSearch,
                                        RecentSearch, FavoriteEntry, PinnedEntry, RecentItemEntry,
                                        CommandHistoryEntry, EntityRoute
services/search.service.ts             searchApi — every /api/search call
services/favorite.service.ts           favoriteApi — /api/favorites
services/pinnedItem.service.ts         pinnedItemApi — /api/pinned
hooks/useSavedSearches.ts, useRecentSearches.ts, useFavorites.ts, usePinnedItems.ts,
      useRecentItems.ts, useRecentCommands.ts, useRecordRecentItem.ts (a "beacon" effect,
      not a query — mounted on every entity detail page)
utils/buildEntityRoute.util.ts         {entityType, entityId, route} → a real ROUTES.* path
components/search/
  CommandPalette.tsx                   Cmd/Ctrl+K — replaces Phase 5's issue-only
                                        GlobalIssueSearchModal (deleted)
  QueryBuilder.tsx                     Visual "Basic" builder ⇄ raw "Query Language" text
  SavedSearchCard.tsx, SavedSearchFormModal.tsx
  SearchResultRow.tsx, EntityListRow.tsx (shared Favorite/Pinned/Recent row)
app/(dashboard)/workspaces/[id]/search/page.tsx        Advanced Search + Saved Views tabs
app/(dashboard)/workspaces/[id]/favorites/page.tsx     Favorites + Pinned tabs
app/(dashboard)/workspaces/[id]/recent/page.tsx        Recently Viewed + Recent Searches tabs
```

## Global Search fans out from ONE resolved permission scope — never search-then-filter

`searchScope.service.ts` is the single place that answers "which workspaces/projects can this user
actually see," replicating `projectAccess.middleware.ts#requireProjectAccess`'s exact visibility
rule (a `private` project needs an explicit active `ProjectMember` row; `public`/`internal` are
visible to any active workspace member) as a query-scope resolver instead of a per-request guard.
Every entity search in `search.repository.ts` takes an ALREADY-narrowed `projectIds`/`workspaceIds`
array and matches only within it — the scope is resolved once per request, before any regex ever
runs, so "never return unauthorized data" is structural, not a filter applied after the fact. Users
are additionally scoped to ONE workspace's membership list only (never a cross-workspace user
search), which would otherwise let one tenant enumerate another tenant's people.

`GET /api/search` (flexible: caller picks `entityTypes` + optional `workspaceId`) and
`GET /api/search/global` (fixed: every entity type, a small limit, tuned for the Cmd/Ctrl+K
palette's instant-results UX) are the same underlying `searchService.search()` call — the spec
lists both as separate endpoints, but one implementation backs both, the same "one implementation,
several route names" precedent `board.service.ts#moveIssues` established in Phase 6.

## Search stays regex-based — text indexes exist as substrate, not yet wired to `$text`

Every entity search (Project/Board/Sprint/Release/Comment/User) matches via case-insensitive regex,
the SAME approach `issue.repository.ts#buildFilterQuery` already used for its own `search` param
since Phase 5. This phase adds a `'text'` index to `Project`/`Board`/`Sprint`/`Release`/`User`/
`IssueComment` (mirroring the text index `Issue` has had since Phase 5) — but, matching that
existing precedent exactly, these indexes are NOT yet queried via `$text`; they're the substrate a
future move to `$text` search would run against. This is a deliberate continuation of an
already-established pattern in this codebase, not a new inconsistency: mixing `$text` for some
entities and regex for others would be worse than being consistently regex-based everywhere for now.
Because every regex query is scoped by an `_id: {$in: [...]}` (or `projectId: {$in: [...]}`) clause
FIRST — built from the permission-narrowed scope, which Mongo can use an index for — the regex only
ever scans a small, already-relevant candidate set, not the full collection.

## The Query Language parser — tokenizer → AST → compiler, each independently testable

`utils/queryLanguage/` is a small, hand-written lexer/recursive-descent-parser pair (not a
parser-generator dependency — the grammar is small and fixed, and a hand-written implementation is
easier for a future contributor to extend by one field or operator). Precedence, low to high:
`OR` < `AND` < `NOT` < comparison/parenthesized group — the same precedence SQL `WHERE` and JQL both
use, so `a = 1 OR b = 2 AND c = 3` parses as `a = 1 OR (b = 2 AND c = 3)`. `ORDER BY` is parsed as a
sibling instruction, not part of the boolean tree.

The **compiler is deliberately pure and synchronous** — it takes the AST plus an ALREADY-RESOLVED
`QueryCompileContext` (name→id maps for status/priority/label/sprint/epic/project/assignee, plus
`currentUserId`/`now`) and returns a Mongo `{filter, sort}` pair with zero DB access of its own. This
means the one file that turns user-typed text into a database query can never accidentally construct
an unscoped query — there is no repository import in `compiler.util.ts` to misuse. All async name
resolution happens in `search.service.ts#buildCompileContext`, which:

1. Walks the AST once (`collectLookupValues`) to find every distinct name the query references
   (`status = "Done"` → `"done"` needs a status-name lookup).
2. Batch-resolves each category in ONE query per category (`projectStatusRepository.listForProjects`,
   `sprintRepository.listForProjects`, `issueRepository.listEpicsForProjects`, etc. — all NEW, additive
   bulk-lookup methods), scoped to the search's own visible-project set.
3. Hands the compiler a plain object of `Map<lowercasedName, ObjectId[]>`s.

**Field registry** (`FIELD_HANDLERS` in `compiler.util.ts`) is a `Record<field, handler>` map — adding
a future field (e.g. a `customFields.x` lookup once that has a defined schema) means adding one entry,
not touching the tokenizer, parser, or any existing field's logic. Supported fields: `key`, `title`,
`description` (text, `=`/`!=` only), `status`, `priority`, `label`, `type`, `sprint`, `epic`,
`project`, `assignee`, `reporter` (id-lookup, `=`/`!=` only), `points` (numeric, all six operators),
`due`/`created`/`updated`/`completed` (date, all six operators). `assignee`/`reporter` special-case
`Me` → the requesting user's id; `sprint` special-cases `Current` → every currently-`active` sprint
in scope. **`workspace =` is deliberately NOT a field** — the endpoint itself is already
workspace-scoped via a required `workspaceId` param, so a redundant in-query workspace filter would
either be a no-op or (worse) a way to attempt scoping outside the already-enforced boundary.

**Relative dates** (`Today`, `Yesterday`, `ThisWeek`, `LastWeek`, `ThisMonth`, `LastMonth`) resolve to
a full PERIOD (`{start, end}`), not a single instant — `created = Today` compiles to
`{$gte: startOfToday, $lt: startOfTomorrow}`, not an open-ended `$gte` that would (incorrectly) also
match every day in the future. `!=` on a period compiles to `$not: {$gte: start, $lt: end}` (Mongo's
`$not` negates the conjunction of its sub-operators — exactly "outside this period").

## Advanced Issue Search reuses the SAME compiled-query path a Saved Search "runs" through

`GET /api/search/issues` and `GET /api/search/saved/:id/execute` both: resolve visible project scope
→ parse the query string → `buildCompileContext` → `compileQuery` → `issueRepository.searchCompiled`
(a NEW method, separate from Phase 5's `issueRepository.list()` — that method's `ListIssuesFilter`
has no way to express OR/NOT/arbitrary nesting, which a compiled query-language filter needs; `list()`
itself is untouched). This is the same "one real implementation, multiple entry points" shape as
`board.service.ts#moveIssues` — a Saved Search is not a separate execution engine, it's a stored
`queryString` run through the exact same pipeline a one-off search uses.

## Saved Search doubles as "Saved View" — one model, not two

The spec lists "Saved Views" (Create/Rename/Duplicate/Delete/Favorite/Pin/Share, Public/Private/
Workspace) and "Saved Searches" as separate feature sections, but they describe the SAME underlying
object: a named, reusable query. `SavedSearch` backs both — a "view" is just a saved search with a
name, and the frontend's Advanced Search page surfaces it as a "Saved Views" tab rather than a
separate model/endpoint pair. **"Public" visibility was NOT implemented** — only `private`/
`workspace`. This app is multi-tenant with Workspace as the tenant boundary everywhere else (Phase 3
onward); a genuinely public saved search would leak one tenant's query text (and by extension a hint
of their issue/label/sprint naming) to every OTHER tenant with zero membership check, directly
contradicting this phase's own "never return unauthorized data" mandate. `BoardFilter`/
`BoardFilterCriteria` (Phase 6) was deliberately NOT reused/extended for this — it's issue-field-shaped
and hard-scoped to one board with no `projectId`/`workspaceId`/entity-type discriminator; genuinely
extending it to be entity-agnostic would have meant restructuring an already-shipped Phase 6 model,
which a new, separate `SavedSearch` model avoids entirely.

## Favorites/Pinned Items are NEW and generic — Board/Project keep their OWN existing mechanism

Board (`Board.favoritedByUserIds`/`pinnedByUserIds` arrays) and Project
(`ProjectMember.isFavorite`/`isPinned` booleans) each already had a favorite/pin mechanism before this
phase — two DIFFERENT storage shapes, neither generic. Rather than migrating either (which would
modify a previous phase's shipped schema) or inventing a third shape for issues/sprints specifically,
the new `Favorite`/`PinnedItem` models are **generic and polymorphic** (`{userId, entityType,
entityId}`) and cover exactly the entity types that never had a mechanism: **Issue** (a genuinely new
capability), **Sprint**, and **SavedSearch**. `POST/GET/DELETE /api/favorites` and `/api/pinned` are
this generic mechanism's endpoints; Board/Project keep their own existing `POST /:id/favorite`-style
routes untouched. The frontend's Favorites/Pinned page is explicit about this split (see its own
in-page note) rather than pretending to be a single unified store that secretly isn't.

`resolveEntitySummary` (`entitySummary.service.ts`) is the one place that turns
`{entityType, entityId}` into `{title, subtitle, route}` for all three of Favorite/PinnedItem/
RecentItem — `route` carries just enough ids (`workspaceId`, `projectId`, `boardId`) for the frontend
to build a real link via `buildEntityRoute.util.ts` without a second round-trip. A target that no
longer exists (deleted since it was favorited/pinned/viewed) resolves to `null` → the DTO's
`isStale: true` — the row still renders (it's a true fact that "you favorited/viewed X"), just
without a working link, rather than the whole list erroring out.

## Recently Viewed vs. Recent Searches — two distinct models, never conflated

`RecentItem` ("Recently Viewed" — pages you opened: issue/project/board/sprint/release) and
`RecentSearch` (queries you ran) are separate models with separate endpoints
(`/api/search/recent-items` vs. `/api/search/recent`), even though the spec's own "Recent Items"
section lists both project/issue/board/sprint views AND "Search History" together. Both use the same
"upsert, bump the timestamp, don't re-insert" pattern (re-viewing the same issue or re-running the
same query moves it to the top instead of duplicating), trimmed to a bounded per-user cap
(`RECENT_SEARCH_LIMIT_PER_USER`/`COMMAND_HISTORY_LIMIT_PER_USER`) — these are UX-convenience lists,
not an audit log. `useRecordRecentItem` is a fire-and-forget "beacon" hook mounted on every entity
detail page (Issue/Project/Board/Sprint/Release), deduplicated per mount so switching tabs on the
same page doesn't re-fire.

## Command Palette — mostly static/client-side; the backend only remembers what ran

`CommandHistory` and `commandPalette.service.ts` exist ONLY to make "Recent"/"Frequent" ranking
possible in the palette — the palette's actual command LIST (navigation targets, "Create Project," …)
is static and lives entirely on the frontend; there's nothing to look up server-side for "what
commands exist." The service does not execute commands itself: a command's real action is either a
client-side route change or an already-existing REST call the frontend makes directly (creating a
project still goes through `POST /api/projects`, unchanged). `CommandHistory.label` is snapshotted at
execution time — same "resolve to a display string at write time" pattern `BoardActivity`/
`IssueHistory` already established — so a later rename doesn't retroactively rewrite history text.

## Query Builder — a flat AND/OR form for the common case, raw text for everything else

The frontend's visual Query Builder (`components/search/QueryBuilder.tsx`) is a deliberate
simplification of the query language's full grammar: it only represents a FLAT list of conditions
joined by ONE combinator (all-AND or all-OR), not arbitrary nested groups with mixed AND/OR/NOT. Most
real filtering ("my high-priority bugs in this sprint") IS a flat AND chain — building a full visual
nested-condition-tree editor is real, separate scope this phase doesn't take on. Switching to
"Query Language" mode exposes the exact same string as raw, freely-editable text with the full
grammar (nesting, NOT, mixed combinators) always available; opening an existing saved query that
uses features the Builder can't represent (parens, `NOT`, mixed `AND`+`OR`) automatically forces
Query Language mode rather than silently mangling it into something representable.

## Smart Views are real Query Language snippets, not a fourth filter engine

"Assigned to Me," "Overdue," "Blocked," etc. are just pre-written query strings (`assignee = Me`,
`due < Today`, `status = Blocked`, ...) that populate the Query Builder/search bar when clicked — they
run through the EXACT same parse-resolve-compile-execute pipeline as anything else typed by hand, not
a separate, parallel filter mechanism. **"My Team" was NOT implemented** — this app has no Team/Group
model anywhere in any prior phase, and fabricating one just to back a single Smart View button would
be scope creep this phase doesn't justify; the button is simply omitted rather than wired to fake
data. "Overdue" is a documented simplification too: `due < Today` doesn't exclude already-completed
issues (the query language has no "field is empty" check yet), so a completed-but-formerly-overdue
issue can still appear — an honest limitation of what the language currently expresses, not a bug.

## Additive-only changes to Phases 1–7 files

- `repositories/project.repository.ts` — added `listVisibleProjectIds` (bulk visibility-scoped id
  resolution for search) and `findManyByIds` (bulk fetch, mirrors `issueRepository`/`userRepository`'s
  own convention). No existing method changed.
- `repositories/projectStatus.repository.ts`, `projectPriority.repository.ts`,
  `projectLabel.repository.ts`, `sprint.repository.ts` — each gained one new `listForProjects`
  bulk-fetch method (query-language name resolution needs to resolve a name across MANY projects at
  once, not one project at a time). No existing method changed.
- `repositories/issue.repository.ts` — added `listEpicsForProjects` (bulk Epic lookup for the `epic =`
  field) and `searchCompiled` (runs an already-compiled query-language filter; separate from `list()`,
  which is untouched) and `countByVersionName` was already there from Phase 7.
- `repositories/workspaceMember.repository.ts` — added `listAllForWorkspaceWithUsers` (unpaginated,
  bounded by realistic team size — same assumption `listForUser`'s own doc comment already makes) for
  resolving `assignee`/`reporter` name lookups against a workspace's full member list at once.
- `services/issue.service.ts#remove` — added three lines cascading `favoriteRepository`/
  `pinnedItemRepository`/`recentItemRepository.deleteAllForEntity('issue', ...)` to the existing
  cascade-delete `Promise.all` — the same one necessary, minimal exception to "don't modify previous
  phases" every earlier phase's own cascade addition already used.
- `services/sprint.service.ts#remove` and `#deleteAllForBoard` — same three-repository cascade for
  `'sprint'`, for the same reason.
- `models/project.model.ts`, `board.model.ts`, `sprint.model.ts`, `release.model.ts`, `user.model.ts`,
  `issueComment.model.ts` — each gained ONE additive `'text'` index (see "Search stays regex-based"
  above). No existing index or field changed.
- `app.ts` — no new side-effect import was needed this phase (Phase 8 introduces no new
  `Express.Request` augmentation — `req.workspaceMember` already exists from Phase 3).
- `frontend/src/layouts/DashboardLayout.tsx` — swapped `GlobalIssueSearchModal` for `CommandPalette`;
  the old component (Phase 5, issue-only, its own doc comment already flagged cross-entity search as
  "a natural extension... not before") had no other callers and was deleted rather than left as dead
  code.
- `frontend/src/components/layout/Sidebar.tsx` — added Advanced Search/Favorites/Recent Activity nav
  items using the same workspace-scoped-with-fallback pattern Issues already established.
- `frontend/src/types/project.types.ts` — no change needed (search/favorites/pinned introduce no new
  `ProjectPermission` — see Permissions below).

## Permissions — no new permission strings

Unlike Phases 6/7 (each of which added one new, narrower `ProjectPermission`), Phase 8 adds **zero**
new permission constants. Every operation here is either (a) already gated by an existing entity's
own visibility rule, re-applied via `searchScopeService` instead of a per-request middleware, or (b)
inherently personal, per-user state (favoriting, pinning, saved searches, recent history) that needs
no role check beyond "is this actually your own row" (enforced in each service — `favoriteService`/
`pinnedItemService`/`savedSearchService` all 404 or 403 on a mismatched `userId`). Creating a
`workspace`-visibility Saved Search requires only active workspace membership
(`requireWorkspaceMemberFromBody`), not a manager-tier permission — sharing a query with your own team
is a low-stakes action, unlike sharing a Sprint/Release which mutates real planning state.

## API endpoints

```
GET    /api/search                                GET    /api/search/global
GET    /api/search/issues                          GET    /api/search/projects
GET    /api/search/users

POST   /api/search/saved                           GET    /api/search/saved
PATCH  /api/search/saved/:id                        DELETE /api/search/saved/:id
POST   /api/search/saved/:id/duplicate              GET    /api/search/saved/:id/execute

GET    /api/search/recent                           DELETE /api/search/recent/:id
DELETE /api/search/recent

GET    /api/search/recent-items                     POST   /api/search/recent-items

GET    /api/search/commands                         POST   /api/search/commands

POST   /api/favorites                               GET    /api/favorites
DELETE /api/favorites/:id

POST   /api/pinned                                   GET    /api/pinned
DELETE /api/pinned/:id
```

`GET /api/favorites`, `GET /api/pinned`, `/api/search/saved/:id/duplicate`,
`/api/search/saved/:id/execute`, `/api/search/recent-items`, and `/api/search/commands` are all
additions beyond the spec's literal endpoint list — a Favorites/Pinned/Saved-Views/Recent-Items page
can't exist without a way to LIST what it shows, and a Saved Search that can't be executed or
duplicated isn't useful, the same "additions beyond the literal list" reconciliation every previous
phase's own docs already make explicit.

## Database schemas

- **SavedSearch** — `workspaceId`, `projectId` (nullable — workspace-wide vs. project-scoped),
  `userId`, `name`, `entityType` (`'issue'` only, extensible), `queryString`, `visibility`
  (`private`/`workspace`), `order`, timestamps.
- **RecentSearch** — `userId`, `workspaceId`, `entityType`, `queryString`, `searchedAt`. Unique on
  `{userId, entityType, queryString}` (upserted).
- **Favorite** — `userId`, `entityType` (`issue`/`sprint`/`savedSearch`), `entityId`, `createdAt`.
  Unique on `{userId, entityType, entityId}`.
- **PinnedItem** — same shape as Favorite plus `order` (a pinned rail is deliberately ordered; a
  favorites list is just a set).
- **RecentItem** — `userId`, `workspaceId`, `entityType` (`issue`/`project`/`board`/`sprint`/
  `release`), `entityId`, `viewedAt`. Unique on `{userId, entityType, entityId}` (upserted).
- **CommandHistory** — `userId`, `workspaceId`, `commandId`, `label` (snapshotted), `executedAt`.

## Real-time

None. Search results, saved searches, favorites, pins, and recent history are all pull-based
(fetched on page load/action), matching the posture Phase 4 already took toward its own lower-traffic
settings-style surfaces — a Favorites list updating a few seconds after you favorite something on
another open tab is an acceptable trade-off for a feature this personal/low-concurrency, and adding a
real-time layer here would be complexity with no real user-facing benefit.

## Verification

Backend: `tsc --noEmit`, `tsc && tsc-alias` (build), and `eslint .` (under `nvm use 20`) all clean.
Frontend: `tsc --noEmit` clean under the default Node in this shell; `eslint` could not be run here
due to the same pre-existing Node-version/flat-config incompatibility documented in Phases 6/7's own
verification sections (unrelated to this phase's code) — re-run it in a Node ≥20 environment before
merging. The frontend dev server was not started this session (per this session's own standing
constraint), so the Command Palette's keyboard navigation, the Query Builder's Basic⇄Advanced-mode
round-trip, and the full search-to-navigate flow have NOT been exercised in a live browser — manually
driving Cmd/Ctrl+K, a query-language search with `AND`/`OR`/relative dates, and saving/running a view
end-to-end is the top priority before treating this phase as fully verified.
