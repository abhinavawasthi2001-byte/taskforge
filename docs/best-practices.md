# Best Practices

Conventions established in Phase 1 that every later phase should keep following.

## General

- **Single responsibility per file.** A file that does one thing (`Navbar.tsx` renders the top bar;
  `httpClient.ts` configures Axios) is easy to find, easy to test, and safe to change without
  surprising a neighbor. If a file's name needs "and" to describe it, split it.
- **No feature-envy across layers.** Components call hooks, hooks call services, services call the
  HTTP client. Skipping a layer (a component importing `httpClient` directly) is the first sign an
  abstraction is being bypassed under deadline pressure — resist it.
- **Environment variables are read once.** `env.constants.ts` (frontend) and `env.config.ts` (backend)
  are the only files that touch `process.env`. Everything else imports the validated `env` object.
  This turns "forgot to set an env var" into a startup crash instead of a runtime `undefined`.
- **Never commit `.env` / `.env.local`.** Commit `.env.example` instead and keep it in sync whenever a
  new variable is introduced.

## Frontend

- Route files (`app/**/page.tsx`) stay thin — data fetching lives in a hook, rendering logic lives in a
  component, and the page just composes them.
- Every API call goes through a `services/*.service.ts` function, never `httpClient` inline in a
  component. This is what makes it possible to add request/response interceptors, retry logic, or swap
  the HTTP client later without touching every component.
- Use `ROUTES.*` constants instead of hardcoded path strings so a route rename doesn't require a
  repo-wide search.
- Prefer TanStack Query for anything server-derived; reach for `store/` (once populated) only for
  genuinely client-only state that doesn't come from the API.

## Backend

- Controllers never import a Mongoose model directly — they call a service, which calls a repository.
  This is what makes controllers testable without spinning up MongoDB.
- Throw `ApiError(statusCode, message)` for any expected failure (not found, validation, unauthorized).
  Let unexpected errors bubble up as plain `Error` — `errorHandler` treats anything that isn't an
  `ApiError` as a 500 and logs it, so bugs surface loudly instead of being silently swallowed.
- Every controller is wrapped in `asyncHandler`. A controller that forgets this and throws inside an
  unresolved promise is a silent hang, not a clean error response.
- Validate request payloads in `validators/` before the controller runs, not inside the controller body.
- Keep `routes/index.routes.ts` as the only file that assembles feature routers — adding a new resource
  should be a one-line `router.use(...)` addition there, not a change scattered across `app.ts`.

## Git hygiene

- `.gitignore` excludes `node_modules`, build output (`.next/`, `dist/`), and all `.env*` files except
  `.env.example`.
- Empty scaffolded folders (`store/`, `models/`, `services/`, etc.) carry a `.gitkeep` so the folder
  structure survives being committed even before a later phase adds real files to them.

## Before merging any change

```bash
# Frontend
cd frontend && npm run typecheck && npm run lint && npm run format:check && npm run build

# Backend
cd backend && npm run typecheck && npm run lint && npm run format:check && npm run build
```
