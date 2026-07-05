# Environment Variables

Both apps read configuration exclusively through a centralized config module
(`frontend/src/constants/env.constants.ts`, `backend/src/config/env.config.ts`) — never `process.env`
directly elsewhere. Missing required variables throw at startup instead of failing silently later.

## Frontend (`frontend/.env.local`, from `frontend/.env.example`)

| Variable                    | Required | Purpose                                                              |
| ---------------------------- | -------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`   | Yes      | Base URL the Axios instance targets for all REST calls.               |
| `NEXT_PUBLIC_SOCKET_URL`     | Yes      | Base URL the Socket.IO client connects to (wired up in a later phase).|
| `NEXT_PUBLIC_APP_NAME`       | No       | Branding string shown in the Navbar and page metadata.                |

`NEXT_PUBLIC_*` is Next.js's required prefix for any variable that must be readable in the browser
bundle — anything without it stays server-only.

## Backend (`backend/.env`, from `backend/.env.example`)

| Variable         | Required | Purpose                                                                    |
| ----------------- | -------- | ----------------------------------------------------------------------------- |
| `NODE_ENV`         | No (default `development`) | Toggles morgan's log format and whether stack traces leak into error responses. |
| `PORT`              | No (default `5000`)        | Port the Express server listens on.                                             |
| `MONGODB_URI`        | Yes                         | Mongoose connection string.                                                        |
| `CLIENT_ORIGIN`       | Yes                         | Single origin allowed by the CORS middleware — must match the frontend's URL.        |

Both `.env.example` files are committed as documentation; the real `.env` / `.env.local` files are
gitignored and never committed.
