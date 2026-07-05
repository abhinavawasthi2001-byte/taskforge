# Frontend Architecture — Phase 1

## Folder structure

```
frontend/
├── .env.example              # Committed template of required env vars
├── .env.local                # Local values, gitignored
├── .prettierrc.json          # Prettier formatting rules
├── .prettierignore
├── eslint.config.mjs         # Flat ESLint config (next/core-web-vitals + typescript + prettier)
├── next.config.ts
├── tsconfig.json
├── public/                   # Static assets served as-is
└── src/
    ├── app/                  # Next.js App Router — routes only, no business logic
    │   ├── layout.tsx        # Root HTML shell, global providers, global CSS
    │   ├── page.tsx          # "/" — landing page
    │   └── (dashboard)/      # Route group: shares a layout without adding "/dashboard" to the URL
    │       ├── layout.tsx    # Wraps children in DashboardLayout
    │       └── dashboard/
    │           └── page.tsx # "/dashboard"
    ├── components/
    │   ├── layout/           # Navbar, Sidebar, Footer — structural, app-wide chrome
    │   ├── common/           # Small reusable pieces shared across features (empty until Phase 2+)
    │   └── ui/                # Low-level presentational primitives (buttons, inputs) (empty until Phase 2+)
    ├── layouts/               # Page-shell compositions (DashboardLayout) that combine components/layout/*
    ├── hooks/                  # Reusable React hooks (data-fetching, UI state)
    ├── services/                # All I/O lives here — HTTP client setup + one module per API resource
    │   └── api/
    │       ├── httpClient.ts     # Single configured Axios instance
    │       └── queryClient.ts     # Single configured TanStack Query client
    ├── store/                      # Reserved for global client state (Zustand/Context) — Phase 2+
    ├── utils/                       # Pure, framework-agnostic helper functions
    ├── types/                        # Shared TypeScript types/interfaces (API contracts, domain models)
    ├── constants/                     # Fixed values: routes, env access — never magic strings inline
    ├── contexts/                       # React context providers, composed under one AppProviders root
    └── styles/                          # Global CSS (imports Bootstrap)
```

### Why each folder exists

- **`app/`** — Owns routing only. Every route file stays thin: it renders a layout/component and wires
  up data hooks. Business logic, styling details, and API calls live elsewhere so routes stay easy to
  scan and don't turn into 300-line files.
- **`components/layout/`** vs **`layouts/`** — `components/layout/*` are the individual pieces (Navbar,
  Sidebar, Footer); `layouts/*` are the compositions that arrange those pieces into a full page shell
  (`DashboardLayout`). Splitting them means a new page shell (e.g. a future `SettingsLayout`) can reuse
  the same Navbar/Sidebar without duplicating markup.
- **`services/`** — The only place allowed to call Axios or the backend directly. Components and hooks
  call a service function, never `httpClient` directly, so swapping the HTTP client or adding
  interceptors touches one file, not every component that fetches data.
- **`hooks/`** — Wraps services in TanStack Query (`useHealthCheck`) so components get loading/error
  state for free instead of re-implementing `useEffect` + `useState` fetch logic per component.
- **`store/`** — Deliberately empty in Phase 1. No feature yet needs cross-component client state; the
  folder exists so the convention is established before it's needed, not filled with a placeholder
  state library nobody uses yet.
- **`contexts/`** — `AppProviders` is the single composition root imported by `app/layout.tsx`. Adding a
  new global provider (theme, auth session) means editing `AppProviders` once, not every layout file.
- **`constants/`** — `env.constants.ts` is the *only* file allowed to read `process.env`; everything
  else imports the validated `env` object. `routes.constants.ts` centralizes URL strings so a route
  rename is a one-line change instead of a repo-wide find/replace.
- **`types/`** — `api.types.ts` mirrors the backend's response envelope exactly, so a change to the
  backend's contract shows up as a type error on the frontend instead of a runtime surprise.

## Why each package was chosen

| Package                          | Reason                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| `next`                              | App Router, file-based routing, SSR/SSG, and the React framework itself.                            |
| `react` / `react-dom`                | Peer dependencies of Next.js.                                                                        |
| `typescript`                          | Static typing across the whole codebase (Rule: "Use TypeScript everywhere").                          |
| `bootstrap`                             | Enterprise-familiar, fast-to-build UI without hand-rolling a design system in Phase 1.                  |
| `@types/bootstrap`                       | Type definitions for Bootstrap's JS APIs (modals, dropdowns) used from TypeScript.                       |
| `axios`                                    | HTTP client with interceptors, typed responses, and better error ergonomics than raw `fetch`.              |
| `@tanstack/react-query`                      | Server-state cache: dedupes requests, handles loading/error/retry, avoids manual `useEffect` fetching.       |
| `@tanstack/react-query-devtools`               | Inspect query cache during development; excluded from production behavior.                                    |
| `react-hook-form`                                | Performant, uncontrolled-first form state management for the forms Phase 2+ will add.                           |
| `zod`                                              | Runtime schema validation; pairs with `react-hook-form` via `@hookform/resolvers` for typed, validated forms.     |
| `@hookform/resolvers`                                | Bridges Zod schemas into React Hook Form's validation resolver API.                                                 |
| `socket.io-client`                                     | Real-time client for the Socket.IO server (wired up once real-time features are implemented in a later phase).       |
| `eslint` / `eslint-config-next`                          | Next.js's recommended lint rules (React hooks, a11y, core web vitals).                                                  |
| `@eslint/eslintrc`                                         | `FlatCompat` shim — `eslint-config-next`'s current release still ships legacy-format configs; this lets the flat `eslint.config.mjs` consume them. |
| `prettier` / `eslint-config-prettier`                        | Consistent formatting; `eslint-config-prettier` turns off ESLint rules that would conflict with Prettier's own formatting decisions. |

## Routing structure

- `/` — public landing page (`app/page.tsx`).
- `/dashboard` — inside the `(dashboard)` route group, wrapped in `DashboardLayout` (Navbar + Sidebar +
  Footer). Route groups (`(dashboard)`) let a set of routes share a layout without the group name
  appearing in the URL.

New authenticated sections in later phases (Issues, Projects, Settings) should live as sibling folders
inside `app/(dashboard)/`, automatically inheriting the same shell.
