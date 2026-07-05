# Backend Architecture — Phase 1

## Folder structure

```
backend/
├── .env.example                # Committed template of required env vars
├── .env                         # Local values, gitignored
├── .prettierrc.json / .prettierignore
├── eslint.config.mjs             # Flat ESLint config (typescript-eslint + prettier)
├── nodemon.json                    # Dev watcher config
├── tsconfig.json                     # NodeNext modules, strict mode, "@/*" path alias
└── src/
    ├── server.ts                       # Entry point: connect DB, then start listening
    ├── app.ts                            # Builds the Express app: middleware + routes + error handlers
    ├── config/                            # Environment loading/validation
    │   └── env.config.ts
    ├── database/                            # Database connection lifecycle
    │   └── connectDatabase.ts
    ├── routes/                                # Express routers — URL wiring only, no logic
    │   ├── index.routes.ts                       # Aggregates every feature router under /api
    │   └── health.routes.ts
    ├── controllers/                                # Request/response handling — calls services, never models directly
    │   └── health.controller.ts
    ├── services/                                     # Business logic (empty until Phase 2+)
    ├── repositories/                                   # Data-access layer, wraps Mongoose models (empty until Phase 2+)
    ├── models/                                           # Mongoose schemas/models (empty until Phase 2+)
    ├── validators/                                         # Request payload validation schemas (empty until Phase 2+)
    ├── middlewares/                                          # Cross-cutting request handling
    │   ├── errorHandler.middleware.ts                            # Centralized error handler — last middleware mounted
    │   └── notFoundHandler.middleware.ts                            # 404 handler — mounted after all routes
    ├── socket/                                                        # Socket.IO server setup (empty until real-time features land)
    ├── utils/                                                           # Framework-agnostic helpers
    │   ├── logger.util.ts                                                  # App-lifecycle logger (startup, DB events, errors)
    │   ├── ApiError.util.ts                                                  # Typed error class carrying an HTTP status code
    │   ├── apiResponse.util.ts                                                # sendSuccess/sendError — the only way routes respond
    │   └── asyncHandler.util.ts                                                # Wraps async controllers so rejections reach next(error)
    ├── types/                                                                    # Type aliases (e.g. AsyncRequestHandler)
    └── interfaces/                                                                # Contracts shared across layers (API response shape)
```

### Why each folder exists (MVC + service layer)

- **`routes/`** — Pure URL-to-controller wiring. A route file should never contain `if` statements or
  database calls — that's a sign the logic belongs in a controller or service instead.
- **`controllers/`** — Translates HTTP (`req`/`res`) into calls against `services/`, then shapes the
  response via `apiResponse.util.ts`. Controllers don't talk to Mongoose models directly — that keeps
  them testable without a database and keeps persistence logic swappable.
- **`services/`** — Business logic and orchestration (e.g. "creating an issue also notifies watchers").
  Empty in Phase 1 because there's no domain logic yet beyond the health check.
- **`repositories/`** — Wraps Mongoose model calls (`find`, `create`, `updateOne`, ...) behind a
  domain-specific interface, so a service asks a repository for data instead of importing a Mongoose
  model directly. This is what makes swapping persistence or mocking data in tests possible without
  touching business logic.
- **`models/`** — Mongoose schemas only. No business logic on schema methods beyond simple derived
  fields.
- **`validators/`** — Request payload schemas (e.g. Zod/Joi) that run before a controller executes,
  keeping input validation out of controllers.
- **`middlewares/`** — Cross-cutting concerns applied across many routes. `errorHandler` and
  `notFoundHandler` are the two Phase 1 ships; auth/rate-limiting middlewares land in later phases.
- **`utils/` vs `services/`** — `utils/` holds stateless, framework-agnostic helpers with no knowledge
  of HTTP or the database (a logger, an error class). `services/` holds business logic that is aware of
  the domain. Mixing the two makes utils hard to reuse and services hard to test.
- **`types/` vs `interfaces/`** — `types/` holds type aliases used for structural typing convenience
  (`AsyncRequestHandler`). `interfaces/` holds explicit contracts multiple layers must satisfy (the API
  response envelope both `apiResponse.util.ts` and the frontend's `api.types.ts` agree on).
- **`socket/`** — Reserved for the Socket.IO server bootstrap once real-time features (live issue
  updates, notifications) are implemented; deliberately empty in Phase 1 since there's nothing to emit
  yet.

## Request lifecycle

```
request → helmet → cors → morgan → express.json/urlencoded → cookieParser
        → /api router → feature router → asyncHandler(controller)
        → sendSuccess(res, ...)              [happy path]
        → notFoundHandler                     [no route matched]
        → errorHandler                          [any thrown/forwarded error]
```

`asyncHandler` wraps every controller so a rejected promise is always forwarded to `next(error)`
explicitly, rather than relying on a specific Express major version's async-rejection behavior. This
keeps `errorHandler` the single place that ever writes an error response, regardless of the Express
version in use.

## Why each package was chosen

| Package                    | Reason                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `express`                      | HTTP server and routing framework.                                                                  |
| `mongoose`                       | Schema-based modeling and querying for MongoDB, with built-in validation and middleware hooks.        |
| `dotenv`                           | Loads `.env` into `process.env` in development; production deployments inject real env vars directly.  |
| `cors`                               | Restricts which frontend origin(s) may call the API — required since frontend and backend are separate apps on different ports/domains. |
| `helmet`                              | Sets security-related HTTP headers (CSP-adjacent headers, `X-Content-Type-Options`, etc.) with sane defaults. |
| `morgan`                                | HTTP request logging (method, path, status, response time) — separate from the app-lifecycle `logger.util.ts`. |
| `cookie-parser`                           | Parses the `Cookie` header into `req.cookies`, needed once JWT is delivered via an httpOnly cookie in a later phase. |
| `typescript`                                | Static typing (Rule: "Use TypeScript everywhere").                                                    |
| `ts-node`                                     | Executes TypeScript directly in development without a separate compile step.                             |
| `nodemon`                                       | Restarts the dev server on file changes.                                                                    |
| `tsconfig-paths`                                  | Resolves the `@/*` import alias at runtime when running via `ts-node`.                                        |
| `tsc-alias`                                         | Rewrites `@/*` aliases to relative paths in the compiled `dist/` output, since Node itself can't resolve `tsconfig.json` paths. |
| `eslint` / `typescript-eslint`                        | Lints TypeScript with type-aware rules.                                                                          |
| `prettier` / `eslint-config-prettier`                   | Consistent formatting; disables ESLint rules that would fight Prettier.                                              |

JWT, Multer, and Socket.IO are part of the documented tech stack but intentionally **not installed
yet** — Phase 1's only backend requirement is the health route, DB connection, and error-handling
scaffolding. Installing packages before a feature that uses them exists would leave dead
dependencies in `package.json`.

## Response contract

Every response — success or error — matches one of:

```ts
{ success: true, message: string, data?: T }
{ success: false, message: string, errors?: unknown }
```

`sendSuccess`/`sendError` in `utils/apiResponse.util.ts` are the only functions that construct these
objects, and `frontend/src/types/api.types.ts` mirrors the shape exactly.
