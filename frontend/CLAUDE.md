# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The Next.js 15 (App Router) + TypeScript frontend for TaskForge, an enterprise issue-tracking platform.
Completely separate from `../backend` — talks to it only via the REST API (`services/*.service.ts` +
axios) and mirrors its response/DTO shapes in `src/types/*.ts` by hand (no shared package).

UI is built entirely on **Ant Design** (not Bootstrap, despite what older docs/specs in this repo may
say — that migration is done) plus **lucide-react** icons and a custom CSS-variable design system for
anything Ant Design doesn't style (dashboard cards, charts, sidebar/navbar chrome).

Deeper architectural writeups exist in `../docs/`:

- `../docs/frontend-architecture.md` — folder-by-folder rationale, package choices (predates the
  Ant Design migration and auth phase — this CLAUDE.md's "Where to look" table is more current).
- `../docs/phase-2-authentication.md` — auth flow, refresh-token rotation, RBAC, security decisions.
- `../docs/phase-3-workspaces.md` — multi-tenant workspace model, invitation/invite-link flows,
  permission design, page consolidation decisions.
- `../docs/phase-4-projects.md` — project role/permission model, visibility-tiered access,
  templates, page consolidation decisions.
- `../docs/phase-5-issues.md` — issue lifecycle, rich-text editor, real-time layer, view/page
  consolidation decisions.
- `../docs/phase-6-boards.md` — Kanban board model, `dnd-kit` drag-and-drop architecture, LexoRank
  ordering, swimlane/filter/statistics scope decisions.
- `../docs/phase-7-sprints.md` — sprint planning/dashboard model, burndown/burnup/velocity charts,
  retrospective/standup UI, release/version management, page/route consolidation decisions.
- `../docs/phase-8-search-productivity.md` — Command Palette architecture, Query Builder design,
  saved searches/favorites/pinned items/recent activity, page/route consolidation decisions.
- `../docs/environment-variables.md` — what every env var does.

## Commands

```bash
npm run dev           # next dev, http://localhost:3000
npm run build           # next build (also type-checks and lints)
npm run start              # next start — run build first
npm run typecheck             # tsc --noEmit
npm run lint                    # eslint
npm run lint:fix                  # eslint --fix
npm run format                      # prettier --write .
npm run format:check                  # prettier --check .
```

No test framework is configured yet — there are no test files or test script.

Requires the backend running at `NEXT_PUBLIC_API_BASE_URL` (see `.env.local`, default
`http://localhost:5000/api`) for anything beyond static pages to work.

## Architecture

**Path alias**: `@/*` → `src/*` (see `tsconfig.json`).

**Provider composition matters** — `src/contexts/AppProviders.tsx` nests, in order: `ThemeProvider` →
`AntdAppProvider` → `QueryProvider` → `AuthProvider` → `WorkspaceProvider` → `ProjectProvider` →
`SidebarProvider`. This is the one file to check when a new global provider needs adding, or when
something inside one provider needs a value from another (e.g. `AuthProvider`'s API calls go through
the axios instance `QueryProvider`'s consumers also use; `WorkspaceProvider` needs
`useAuth().isAuthenticated` before it fetches anything; `ProjectProvider` needs
`WorkspaceProvider`'s `currentWorkspace` before it can fetch that workspace's projects).

**Critical gotcha — Ant Design + React Server Components**: any Ant Design component accessed via a
dotted static sub-property (`Typography.Title`, `Layout.Content`, `Input.Password`, `Menu.Item`, …)
resolves to `undefined` when rendered from a Server Component in this Next.js/antd version — but
works fine from a Client Component. This was confirmed by isolating it with a throwaway debug route
during the Bootstrap→Ant Design migration. **Every file under `components/ui/`, `components/auth/`,
`components/dashboard/`, `components/layout/`, `components/workspace/`, `components/project/`,
`components/issue/`, `components/richtext/`, and `layouts/` is marked `'use client'`** as the
systematic fix. If you add a new component that imports antd, keep it a Client Component — don't try
to make it a Server Component "for performance," it will break at build time with an opaque
"Element type is invalid" error.

**`components/ui/` is a wrapper layer, not a re-export**: every Ant Design primitive the app uses gets
a thin wrapper here (e.g. `Button.tsx` wraps antd's `Button`) so feature code imports from `@/components/ui`
(barrel: `components/ui/index.ts`) instead of `antd` directly. This is the seam for future
customization — if a component needs app-wide behavior changes, it happens in one wrapper file, not
at every call site. `messageHelper.ts`/`notificationHelper.ts` are the centralized toast/notification
APIs (theme-aware, work outside React via `providers/antdApiBridge.ts` — see below).

**Page headers — two sanctioned shapes, pick deliberately, don't invent a third**: every dashboard
page's header renders through one of these — a page hand-rolling `Typography.Title` as its own
top-level heading instead is drift, not a legitimate third pattern.

- `components/ui/PageHeader.tsx` — the default for a simple page (title, optional description,
  optional breadcrumb, a right-aligned actions slot). Used by the majority of `page.tsx` files.
- `components/board/BoardHeader.tsx` / `components/sprint/SprintHeader.tsx` — for a tab-based
  detail page (Board's Board/Backlog/Sprints/Dashboard/Activity/Settings tabs; Sprint's own
  Board/Planning/Dashboard/Retrospective/Standup tabs), each rendering a tabbed sub-nav plus a
  dropdown actions menu. `PageHeader` deliberately doesn't support tabs or a dropdown menu —
  retrofitting it to do both would make it worse for its simple, common case — so this is a
  second, equally sanctioned shape rather than a variant of `PageHeader`.
- `components/issue/IssueDetailHeader.tsx` — a third shape, for the Issue Detail page only:
  inline-editable title, type badge, and a dropdown actions menu, but no tab sub-nav (an issue
  doesn't have Board/Sprint's multiple sub-pages). Same reasoning as the tab-based pair above —
  purpose-built for what one specific detail page needs, not a generic component other pages
  should reach for.
- Legitimately exempt: the 6 standalone auth pages (`AuthLayout` instead), the top-level
  `/dashboard` page (`WelcomeHeader`), and `app/page.tsx`/`app/unauthorized/page.tsx` (outside the
  dashboard shell entirely, no page-header concept applies).

**Theming — two systems, kept in sync by convention**:

- Ant Design's own components are themed via `ConfigProvider` in `src/theme/ThemeProvider.tsx`, fed
  tokens from `src/theme/tokens.constants.ts` + `themes.config.ts` (light/dark) and per-component
  overrides in `componentOverrides.config.ts`.
- Everything else (dashboard cards, charts, sidebar/navbar backgrounds) uses CSS custom properties
  defined in `src/styles/variables.css` (`:root` = light, `[data-theme='dark']` overrides), applied
  via the `data-theme` attribute `ThemeProvider` sets on `<html>`.
- `THEME_TOKENS.colorPrimary`/`fontFamily` (JS) and `--tf-color-primary`/`--tf-font-family` (CSS) must
  be changed together — CSS can't import a JS module, so this is a deliberate, low-churn duplication.
- Light/Dark/**System** mode: `src/theme/ThemeModeContext.ts` + `ThemeProvider.tsx`. The user's
  preference persists to `localStorage`; `src/theme/noFlashThemeScript.ts` is inlined into
  `app/layout.tsx`'s `<head>` and runs before hydration so there's no flash of the wrong theme.

**Auth — where tokens live and how refresh works**: see `../docs/phase-2-authentication.md` for the
full flow. Short version: the access token lives in an in-memory JS variable
(`services/api/accessTokenStore.ts`) — never localStorage — and is attached to every request by an
interceptor in `services/api/httpClient.ts`. A 401 from any endpoint except the auth endpoints
themselves triggers exactly one in-flight `POST /auth/refresh` (concurrent 401s await the same
promise) using the httpOnly refresh cookie the browser sends automatically. `contexts/AuthProvider.tsx`
calls `/auth/refresh` once on mount to silently restore a session; `contexts/AuthContext.ts` exposes
`useAuth()` (`user`, `isLoading`, `login`, `logout`, `logoutAll`, `setUser`, `hasPermission`).

**Route protection**: `components/auth/ProtectedRoute.tsx` (wraps `app/(dashboard)/layout.tsx`) and
`PublicRoute.tsx` (wraps `app/(auth)/layout.tsx`) are client-side gates that key off
`useAuth().isAuthenticated`/`isLoading`. `/verify-email` and `/unauthorized` are deliberately
_standalone_ top-level routes, not inside either group — a verification link can be opened by someone
already authenticated elsewhere, and `/unauthorized` specifically targets authenticated-but-forbidden
users, so neither guard is appropriate for them.

**Dashboard data is currently mocked**: `services/dashboard.service.ts` returns static mock data
shaped exactly like `types/dashboard.types.ts` (`DashboardSummary`), consumed via TanStack Query in
`hooks/useDashboardSummary.ts`. It's structured to swap for a real `httpClient.get(...)` call later
with zero changes to any dashboard component — the Issues domain exists now (Phase 5) but this
top-level `/dashboard` widget hasn't been wired to it yet; the per-project dashboard
(`workspaces/[id]/projects/[projectId]/page.tsx`) already shows real issue counts via
`ProjectStatisticsDto`.

**Sidebar/Navbar state**: `contexts/SidebarContext.ts` + `SidebarProvider.tsx` hold the collapsed
(260px/80px) state shared between the Navbar's hamburger toggle and the Sidebar's own collapse
button — both need to stay in sync, so neither owns the state itself.

**Workspaces (Phase 3)**: `contexts/WorkspaceContext.ts` + `WorkspaceProvider.tsx` own "which
workspace is currently active" app-wide — the Sidebar's `WorkspaceSwitcher`, page headers, and every
workspace-scoped page read `currentWorkspace`/`hasPermission()` from here rather than re-deriving it.
The provider fetches a small, unpaginated, active-only workspace list purely to resolve the
switcher/current-workspace UI; the full searchable/paginated Workspaces List page
(`app/(dashboard)/workspaces/page.tsx`) calls `workspaceApi.list()` directly with its own params and
manages its own cursor/"Load more" state — cursor-paginated lists in this app are NOT built on
TanStack Query's `useInfiniteQuery`, just plain `useState` + direct service calls, matching the
simple-async-function convention `EditProfileForm`/`SessionsPage` already use elsewhere. The "last
selected workspace" persists to `localStorage` (`constants/workspaceStorage.constants.ts`), with a
small MRU list backing the switcher's "Recent" section. See `../docs/phase-3-workspaces.md` for why
workspace roles are a separate system from the global `UserRole`, and why email invitations and
reusable invite links are modeled/routed as two distinct flows.

**Projects (Phase 4)**: `contexts/ProjectContext.ts` + `ProjectProvider.tsx` own "which project is
currently active WITHIN the active workspace" — one level below `WorkspaceProvider` in the
hierarchy (Workspace → Projects → Selected Project). It resets whenever the active workspace
changes, since each workspace has its own `localStorage` key
(`constants/projectStorage.constants.ts`) — switching workspaces naturally restores that
workspace's own last-selected project (or none) instead of carrying over the previous one. The
Sidebar's `ProjectSwitcher` renders directly below `WorkspaceSwitcher` and, unlike
`WorkspaceSwitcher`, navigates to the project's dashboard on selection (there's no
"workspace-level landing page" a selection needs to preserve staying on). `ProjectDto.myRole` is
`null` for an "implicit viewer" — a workspace member who can see a `public`/`internal` project
without an explicit `ProjectMember` row; `ProjectRoleBadge` renders that as a plain "Viewer" tag.
See `../docs/phase-4-projects.md` for the full visibility-tiered access model and why project roles
are a third, independent system from both `UserRole` and `WorkspaceRole`.

**Issues (Phase 5)**: no context/provider of its own — an issue isn't "active app-wide" the way a
workspace/project is, it's scoped to whatever page/tab is open. `hooks/useProjectTaxonomy.ts`
combines Phase 4's `useProjectStatuses`/`useProjectPriorities`/`useProjectLabels` into id-keyed
`Map`s, since `IssueListItemDto`/`IssueDto` deliberately carry `statusId`/`priorityId`/`labelIds`
as raw ids, not embedded names/colors (the frontend already has that project's taxonomy loaded for
filters/forms — no reason for the backend to re-embed it on every issue). Mutations follow the
same "simple async function" convention as everywhere else in this app — `issueApi.xxx()` called
directly from the component, then a `refetch()`/`queryClient.invalidateQueries()`, NOT a
`useMutation` layer. `components/richtext/RichTextEditor.tsx` (editable) and `RichTextContent.tsx`
(read-only, via `generateHTML` — no live editor instance needed just to display a comment) share
one TipTap extension set so authored content renders identically wherever it's shown; both are
used for `Issue.description` AND `IssueComment.body`. Real-time
(`services/socket/socketClient.ts` — one shared `socket.io-client` instance, `auth` as a function
so the CURRENT access token is read on every reconnect) is consumed via `hooks/useIssueRealtime.ts`
(one issue's detail page — also exposes typing/presence state) and
`hooks/useProjectIssuesRealtime.ts` (list-level cache invalidation only). Cursor-paginated Issues
lists (`components/issue/IssuesListView.tsx`, shared by both the workspace-wide and project-scoped
Issues pages) use the same local-state + direct-service-call "Load more" pattern as the Workspaces
List page — not `useInfiniteQuery`. **Gotcha**: `z.coerce.number()` (zod v4) breaks
`zodResolver`'s `Resolver<T>` generic unification with `useForm<T>` under this repo's
`@hookform/resolvers` version — keep numeric react-hook-form fields as plain `z.number()` and
convert the DOM input's string value to `Number(...)` explicitly inside the `Controller`'s
`onChange`, not via schema coercion. See `../docs/phase-5-issues.md` for the full reconciliation of
what's in the spec's literal endpoint/page lists vs. what was added or consolidated.

**Boards (Phase 6)**: `components/board/KanbanBoard.tsx` runs ONE `@dnd-kit` `DndContext` for both
column drag and card drag, distinguished via each draggable's `data.type` (`'column'` vs `'card'`)
— not two separate contexts. A column's card list is registered as its own `useDroppable` zone
(`dropzone-${columnId}`) independent of the column's own `useSortable` registration
(`column-${columnId}`), which is what lets a card be dropped onto an otherwise-empty column (a
`SortableContext` with zero items has no drop target on its own). `onDragOver` live-reorders local
component state for a smooth cross-column preview; `onDragEnd` persists via
`PATCH /:id/move-issue` and just calls the passed-in `onSettled` (a `refetch()`) on success OR
failure, matching this app's "mutate, then refetch" convention rather than hand-rolled optimistic
cache patching. Swimlane grouping (`components/board/SwimlaneBoardView.tsx`) and card density are
plain `useState` — like Issues' table/list/compact toggle, neither is persisted server-side (see
`types/board.types.ts`'s doc comment) — and swimlane view is deliberately READ-ONLY (no
`DndContext`), since a swimlane-reshuffled visual order would drift from a column's real rank order.
`IssueQuickViewDrawer` (Phase 5) is reused as-is for the card-click preview on every board page —
no new preview component was built. See `../docs/phase-6-boards.md` for the full drag-and-drop
architecture and the reasoning behind every other Board scope decision (columns mapping to
`ProjectStatus`, `BoardIssuePosition` unifying column+backlog ordering, WIP limits warning instead
of blocking, Calendar/Timeline staying explicit placeholders).

**Sprints, Releases & Versions (Phase 7)**: Sprints are Board-scoped, not Project-scoped — there's
no project-wide sprint list, only `boards/[boardId]/sprints/`, one level below Boards (mirroring
Backlog/Dashboard). The Active Sprint Board (`[sprintId]/page.tsx`) reuses `KanbanBoard` AS-IS —
it fetches the same `useBoard(boardId)` data and filters each column's cards down to
`card.sprintId === sprintId` before rendering, so drag-and-drop is the exact same component/API
calls Phase 6 built, just pre-filtered. Sprint Planning (`[sprintId]/planning/page.tsx`) reuses
`BoardCard`/`BoardCardOverlay` verbatim for its Backlog/This-Sprint columns — no second card type —
but moves issues via explicit Add/Remove buttons rather than a second `@dnd-kit` drag surface (a
deliberate, documented scope decision; see `../docs/phase-7-sprints.md`). Burndown/Burnup/Velocity
(`components/sprint/{Burndown,Burnup,Velocity}Chart.tsx`) are `recharts` line/bar charts styled with
the same `--tf-color-*` CSS variables `ActivityOverviewChart` already established — no new charting
library. Releases/Versions are Project-scoped, not Board-scoped: Release List/Details live under
`projects/[projectId]/releases/`, while Versions are a new "Versions" tab inside the existing
Project Settings page (`settings/page.tsx`) alongside Labels/Statuses/Priorities — not a page of
their own, matching how those other per-project taxonomies are already surfaced. The Sidebar's
"Sprints" nav item (previously a dead `/sprints` placeholder link) now falls back to the same
Boards-list href Boards itself uses when no board is active; a new "Releases" nav item falls back
to the Projects list. See `../docs/phase-7-sprints.md` for the full reasoning.

**Advanced Search, Saved Views & Productivity (Phase 8)**: `components/search/CommandPalette.tsx`
(Cmd/Ctrl+K) replaces Phase 5's issue-only `GlobalIssueSearchModal` (deleted, no other callers) —
empty-query state shows Pinned/Recently-Viewed/Recent-Searches/Quick-Actions, a 2+ character query
runs `searchApi.globalSearch` and groups results by entity type, and ONE flat keyboard-navigable row
list spans both states so arrow keys/Enter behave identically regardless of what's showing.
`components/search/QueryBuilder.tsx` is a deliberate simplification: a flat AND/OR condition list
("Basic" mode) that round-trips to/from the full Query Language grammar ("Query Language" mode,
plain text) — opening a saved query too structurally rich for the flat form (nested parens, `NOT`,
mixed AND+OR) automatically forces text mode rather than mangling it. `SavedSearch` backs BOTH the
spec's "Saved Views" and "Saved Searches" — one page (`workspaces/[id]/search`), tabbed, not two
routes. Favorites/Pinned Items are their own generic mechanism covering Issue/Sprint/SavedSearch
ONLY — Board/Project keep their pre-existing favorite/pin buttons and pages; the new
`workspaces/[id]/favorites` page is explicit in its own copy about that split rather than pretending
to be a single unified store. `useRecordRecentItem` is a fire-and-forget "beacon" hook mounted on
every entity detail page (Issue/Project/Board/Sprint/Release) for the "Recently Viewed" list at
`workspaces/[id]/recent`. See `../docs/phase-8-search-productivity.md` for the full reasoning.

## Where to look

| Concern                                                              | File(s)                                                                                                                                             |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Env vars                                                             | `src/constants/env.constants.ts` — the only file that reads `process.env`                                                                           |
| Route path constants                                                 | `src/constants/routes.constants.ts`                                                                                                                 |
| Root layout, no-flash theme script injection                         | `src/app/layout.tsx`                                                                                                                                |
| Provider composition order                                           | `src/contexts/AppProviders.tsx`                                                                                                                     |
| Auth state/hook                                                      | `src/contexts/AuthContext.ts`, `AuthProvider.tsx`                                                                                                   |
| Axios instance + refresh interceptor                                 | `src/services/api/httpClient.ts`                                                                                                                    |
| In-memory access token                                               | `src/services/api/accessTokenStore.ts`                                                                                                              |
| All `/api/auth` calls                                                | `src/services/auth.service.ts`                                                                                                                      |
| Dashboard mock data                                                  | `src/services/dashboard.service.ts`                                                                                                                 |
| Ant Design theme tokens (light/dark)                                 | `src/theme/themes.config.ts`, `tokens.constants.ts`, `componentOverrides.config.ts`                                                                 |
| CSS custom properties (spacing/radius/shadows/colors)                | `src/styles/variables.css`                                                                                                                          |
| Ant Design SSR style extraction                                      | `src/providers/AntdRegistryProvider.tsx`                                                                                                            |
| Theme-aware message/notification bridge                              | `src/providers/antdApiBridge.ts`, `AntdAppProvider.tsx`                                                                                             |
| Ant Design component wrappers (barrel import)                        | `src/components/ui/index.ts`                                                                                                                        |
| Route guards                                                         | `src/components/auth/ProtectedRoute.tsx`, `PublicRoute.tsx`                                                                                         |
| Auth forms/components                                                | `src/components/auth/{AuthLayout,PasswordStrengthInput,AvatarUploader,EditProfileForm,ChangePasswordForm,ProfileCard,SessionCard,UserDropdown}.tsx` |
| Dashboard section components                                         | `src/components/dashboard/*.tsx` (barrel: `index.ts`)                                                                                               |
| App shell (Navbar/Sidebar/Footer)                                    | `src/components/layout/*.tsx`, composed in `src/layouts/DashboardLayout.tsx`                                                                        |
| Shared TypeScript types                                              | `src/types/{api,auth,dashboard,health}.types.ts`                                                                                                    |
| Zod schemas + password-rule checklist source                         | `src/validators/auth.schemas.ts`                                                                                                                    |
| Public auth pages                                                    | `src/app/(auth)/{login,register,forgot-password,reset-password}/page.tsx`                                                                           |
| Standalone (unguarded) pages                                         | `src/app/{verify-email,unauthorized}/page.tsx`                                                                                                      |
| Profile/session settings pages                                       | `src/app/(dashboard)/settings/{profile,sessions}/page.tsx`                                                                                          |
| Active-workspace state/hook                                          | `src/contexts/WorkspaceContext.ts`, `WorkspaceProvider.tsx`                                                                                         |
| All `/api/workspaces` calls                                          | `src/services/workspace.service.ts`                                                                                                                 |
| Workspace/member/invitation TanStack Query hooks                     | `src/hooks/useWorkspace{,s,Members,Invitations,Activity,Statistics}.ts`                                                                             |
| Workspace-scoped role/permission enums                               | `src/types/workspace.types.ts`                                                                                                                      |
| Workspace components (cards, switcher, badges, modals)               | `src/components/workspace/*.tsx` (barrel: `index.ts`)                                                                                               |
| Workspace pages (list/create/dashboard/members/invitations/settings) | `src/app/(dashboard)/workspaces/**/page.tsx`                                                                                                        |
| Standalone invitation/invite-link pages                              | `src/app/invitations/[token]/page.tsx`, `src/app/join/[token]/page.tsx`                                                                             |
| Active-project state/hook                                            | `src/contexts/ProjectContext.ts`, `ProjectProvider.tsx`                                                                                             |
| All `/api/projects` (+ `/api/project-templates`) calls               | `src/services/project.service.ts`                                                                                                                   |
| Project TanStack Query hooks                                         | `src/hooks/useProject{,s,Members,Activity,Dashboard,Labels,Statuses,Priorities,Templates}.ts`                                                       |
| Project-scoped role/permission enums                                 | `src/types/project.types.ts`                                                                                                                        |
| Project components (cards, switcher, badges, uploads, add-member)    | `src/components/project/*.tsx` (barrel: `index.ts`)                                                                                                 |
| Project pages (list/create/dashboard/members/settings)               | `src/app/(dashboard)/workspaces/[id]/projects/**/page.tsx`                                                                                          |
| All `/api/issues` calls                                              | `src/services/issue.service.ts`                                                                                                                      |
| Issue TanStack Query hooks                                           | `src/hooks/useIssue{,s,Stats,Comments,Attachments,Watchers,Checklists,TimeLogs,Activity,Relations,Subtasks}.ts`, `useProjectTaxonomy.ts`             |
| Issue-scoped/project-list real-time hooks + socket client            | `src/hooks/useIssueRealtime.ts`, `useProjectIssuesRealtime.ts`, `src/services/socket/socketClient.ts`                                               |
| Rich-text editor (editable) / renderer (read-only)                   | `src/components/richtext/RichTextEditor.tsx`, `RichTextContent.tsx`                                                                                  |
| Issue components (table/rows/badges/comments/checklist/time/attachments/watchers/relations) | `src/components/issue/*.tsx` (barrel: `index.ts`)                                                                                |
| Issue types + shared enums                                           | `src/types/issue.types.ts`                                                                                                                          |
| Issue pages (workspace-wide list, project list, create, detail)      | `src/app/(dashboard)/workspaces/[id]/issues/page.tsx`, `.../projects/[projectId]/issues/**/page.tsx`                                                 |
| Ctrl/Cmd+K global search + per-issue keyboard shortcuts               | `src/components/issue/GlobalIssueSearchModal.tsx` (mounted in `layouts/DashboardLayout.tsx`), `src/hooks/useIssueKeyboardShortcuts.ts`               |
| All `/api/boards` calls                                              | `src/services/board.service.ts`                                                                                                                      |
| Board TanStack Query hooks + real-time                               | `src/hooks/useBoard{,Dashboard,Backlog,Filters,Activity,Realtime}.ts`                                                                                 |
| Kanban drag-and-drop (DndContext, column/card sortables)             | `src/components/board/KanbanBoard.tsx`, `BoardColumnComponent.tsx`, `BoardCardComponent.tsx`                                                          |
| Board components (header/toolbar/filters/statistics/forms)          | `src/components/board/*.tsx` (barrel: `index.ts`)                                                                                                     |
| Board types + swimlane/density enums                                 | `src/types/board.types.ts`                                                                                                                            |
| Board pages (list/kanban/backlog/dashboard/settings/activity)        | `src/app/(dashboard)/workspaces/[id]/projects/[projectId]/boards/**/page.tsx`                                                                         |
| All `/api/sprints` calls                                             | `src/services/sprint.service.ts`                                                                                                                     |
| Sprint TanStack Query hooks + real-time                              | `src/hooks/useSprint{,s,Planning,Dashboard,Burndown,Burnup,Velocity,Goals,Retrospective,Standups,Activity,Realtime}.ts`                               |
| Sprint components (header/forms/capacity/charts/goals/retro/standup) | `src/components/sprint/*.tsx` (barrel: `index.ts`)                                                                                                    |
| Sprint types + burndown/burnup/velocity shapes                       | `src/types/sprint.types.ts`                                                                                                                           |
| Sprint pages (list/board/planning/dashboard/retrospective/standup)   | `src/app/(dashboard)/workspaces/[id]/projects/[projectId]/boards/[boardId]/sprints/**/page.tsx`                                                       |
| All `/api/releases` calls                                            | `src/services/release.service.ts`                                                                                                                    |
| Release TanStack Query hooks                                         | `src/hooks/useRelease.ts`, `useReleases.ts`                                                                                                          |
| Release components + types                                           | `src/components/release/*.tsx` (barrel: `index.ts`), `src/types/release.types.ts`                                                                     |
| Release pages (list/details)                                         | `src/app/(dashboard)/workspaces/[id]/projects/[projectId]/releases/**/page.tsx`                                                                       |
| Version CRUD (Project Settings' "Versions" tab)                      | `src/hooks/useProjectVersions.ts`, `src/services/project.service.ts` (`listVersions`/etc.), `settings/page.tsx`'s `VersionsTab`                       |
| Command Palette (Cmd/Ctrl+K)                                          | `src/components/search/CommandPalette.tsx`, mounted in `src/layouts/DashboardLayout.tsx`                                                              |
| Query Builder (Basic ⇄ Query Language modes)                          | `src/components/search/QueryBuilder.tsx`                                                                                                              |
| All `/api/search` calls + Saved Search/Recent Search/Recent Item/Command History hooks | `src/services/search.service.ts`, `src/hooks/use{SavedSearches,RecentSearches,RecentItems,RecentCommands,RecordRecentItem}.ts` |
| All `/api/favorites` / `/api/pinned` calls                            | `src/services/favorite.service.ts`, `src/services/pinnedItem.service.ts`, `src/hooks/useFavorites.ts`, `src/hooks/usePinnedItems.ts`                   |
| Search/Saved-Views/Favorites/Pinned/Recent-Activity pages              | `src/app/(dashboard)/workspaces/[id]/{search,favorites,recent}/page.tsx`                                                                               |
| Search types + entity-route builder                                   | `src/types/search.types.ts`, `src/utils/buildEntityRoute.util.ts`                                                                                      |
