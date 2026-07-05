# Phase 2 — Authentication & User Management

## Folder structure

### Backend (`backend/src/`)

```
constants/
  roles.constants.ts        Role hierarchy + role→permission map (RBAC single source of truth)
models/
  user.model.ts              User document — profile fields, password hash, lock state
  session.model.ts            One record per signed-in device
  refreshToken.model.ts        Hashed, single-use, TTL-indexed refresh token records
  verificationToken.model.ts    Hashed email-verification tokens, TTL-indexed
  passwordResetToken.model.ts    Hashed password-reset tokens, TTL-indexed
repositories/
  user.repository.ts          All User persistence — services never import the Mongoose model
  session.repository.ts        Session persistence
  token.repository.ts           Refresh/verification/reset token persistence
services/
  auth.service.ts              Register/login/refresh/logout/forgot/reset — the core state machine
  user.service.ts               Profile/password/avatar/session management for the signed-in user
  email.service.ts               Sends (or, in dev, logs) verification/reset emails
  storage.service.ts              Avatar storage — local disk now, Cloudinary-ready
validators/
  auth.validators.ts             Zod DTOs — the authoritative request-shape/password-policy checks
middlewares/
  validate.middleware.ts          Runs a Zod schema against req.body, replaces it with the parsed result
  authenticate.middleware.ts       Verifies the access token, attaches req.auth
  authorize.middleware.ts           Role/permission gates, mounted after authenticate
  rateLimit.middleware.ts            Per-route-class rate limiters (general/auth/email)
  sanitize.middleware.ts              Strips Mongo operator keys ($…) from request bodies
  upload.middleware.ts                 Multer config for avatar uploads (memory storage, mime allowlist)
controllers/
  auth.controller.ts                   Thin HTTP layer over authService — no business logic
  user.controller.ts                    Thin HTTP layer over userService
routes/
  auth.routes.ts                        Wires all 16 /api/auth endpoints to their middleware chains
utils/
  jwt.util.ts                           Sign/verify short-lived access tokens
  cryptoToken.util.ts                    Opaque refresh/verification/reset token generation + HMAC hashing
  password.util.ts                       bcrypt hash/verify
  device.util.ts                         User-Agent → browser/OS for the sessions list
  refreshCookie.util.ts                  Centralizes the httpOnly refresh-cookie attributes
  userMapper.util.ts                      Maps Mongoose documents to the public-facing DTOs
interfaces/
  auth.interface.ts                       PublicUserDto/SessionDto/AuthResultDto contracts
```

**Why tokens get their own models instead of one "Token" collection**: refresh, verification, and
reset tokens have different lifecycles (rotation + reuse detection vs. single delete-on-resend vs.
single-use-then-mark-used) and different TTLs. Separate schemas keep each lifecycle's invariants
explicit instead of a shared model with a `type` discriminator and conditionally-relevant fields.

**Why `repositories/` sits between `services/` and the models**: `auth.service.ts` orchestrates
business rules (lockout thresholds, token rotation, "which emails to send when") but never
constructs a Mongoose query directly — that's what makes `authService.login` readable as a
sequence of decisions rather than a wall of `.findOne()`/`.updateOne()` calls.

### Frontend (`frontend/src/`)

```
types/auth.types.ts                   AuthUser/AuthSession — mirrors the backend's DTOs exactly
validators/auth.schemas.ts            Zod schemas + the PASSWORD_RULES array the strength meter renders from
services/api/accessTokenStore.ts      In-memory access-token holder (see "Where tokens live" below)
services/api/httpClient.ts            Axios instance + the single-flight refresh-and-retry interceptor
services/auth.service.ts              Every /api/auth call — components never call axios directly
contexts/AuthContext.ts               Context shape + useAuth()
contexts/AuthProvider.tsx             Owns `user`/`isLoading`, runs the boot-time silent refresh
hooks/useSessions.ts                  TanStack Query wrapper around GET /auth/sessions
components/auth/
  AuthLayout.tsx                       Shared shell for the public auth pages
  ProtectedRoute.tsx                    Auth gate for /(dashboard)/**
  PublicRoute.tsx                        Inverse gate for /(auth)/**
  PasswordStrengthInput.tsx               Live rule checklist + strength bar
  AvatarUploader.tsx                       Pick → crop (react-easy-crop) → upload → delete
  EditProfileForm.tsx / ChangePasswordForm.tsx
  ProfileCard.tsx / SessionCard.tsx / UserDropdown.tsx
app/(auth)/{login,register,forgot-password,reset-password}/page.tsx
app/verify-email/page.tsx             Standalone — NOT under (auth)'s PublicRoute (see below)
app/unauthorized/page.tsx             Standalone — same reason
app/(dashboard)/settings/{profile,sessions}/page.tsx
```

**Why `verify-email` and `unauthorized` are standalone routes, not inside the `(auth)` group**:
`(auth)/layout.tsx` wraps every page in `PublicRoute`, which redirects an already-authenticated
visitor straight to the dashboard. A verification link can be opened by someone who's signed in on
that browser in another tab — they still need to see the verification result, not get bounced away.
Same logic for `/unauthorized`: it exists specifically for authenticated-but-forbidden users, so a
guard that redirects authenticated users would defeat its purpose.

## Authentication flow

```
1. POST /register        → creates User (isEmailVerified: false), sends verification email
2. GET the email          → user clicks .../verify-email?token=...
3. POST /verify-email     → isEmailVerified: true
4. POST /login            → rejected with 403 until step 3 is done
```

Unverified accounts cannot log in at all (`authService.login` throws before issuing any token) —
this is enforced server-side regardless of what the frontend does. `/resend-verification` and the
login page's inline "Resend email" link both invalidate and replace any prior token.

**Account lockout**: each failed password attempt increments `failedLoginAttempts`. At
`MAX_FAILED_LOGIN_ATTEMPTS` (default 5), the account locks for `ACCOUNT_LOCK_MINUTES` (default 15) —
during that window even the *correct* password is rejected with 423, not 401, so the client can show
"try again in N minutes" instead of a generic error. A successful login resets the counter.

## Refresh token flow

TaskForge issues two tokens at login:

| Token | Lifetime | Where it lives | Purpose |
|---|---|---|---|
| Access token | 15 min | In-memory JS variable on the client (`accessTokenStore.ts`) | Sent as `Authorization: Bearer` on every API call |
| Refresh token | 7 days | httpOnly, `Secure` (prod), `SameSite=Lax` cookie scoped to `/api/auth` | Exchanged for a new access token when the old one expires |

**Never in localStorage, ever.** The access token is deliberately kept in a plain module-level
variable, not React state and not any Web Storage API — a page reload wipes it clean, and no
synchronous JS running on the page (a compromised third-party script, an XSS payload) can read it
from storage because it was never written there. Losing it on reload is fine because of step 2 below.

**Boot sequence (`AuthProvider`)**:
1. On mount, call `POST /auth/refresh` with no body — the browser attaches the httpOnly cookie
   automatically (JS never touches it).
2. If the cookie is present and its server-side record is valid, the response includes a fresh
   access token + the user — the session is restored silently, no login screen flash for returning
   users.
3. If there's no valid cookie, `restoreSession()` resolves to `null` and route guards send the user
   to `/login`.

**Automatic refresh on expiry (`httpClient.ts`)**: any request that comes back `401` (except the
auth endpoints themselves, to avoid loops) triggers exactly one `POST /auth/refresh` — concurrent
401s from a burst of requests all await the *same* in-flight promise (`refreshPromise`) instead of
firing N redundant refresh calls, then all retry with the new token.

**Rotation with reuse detection (the actual security property)**: every refresh token is single-use.
`authService.refresh`:
- Looks up the token's hash, checks it's unexpired/unrevoked.
- If `usedAt` is already set, the token was replayed — this can only happen if it leaked (network log,
  browser history, a stolen cookie file). The server revokes the *entire session* (every refresh token
  tied to it) rather than just rejecting the one request, so a stolen-and-reused token doesn't grant
  the attacker a fresh foothold.
- Otherwise: mark the old token used, issue a new one linked via `replacedByTokenHash`, and return it.

A stolen refresh token is therefore useful for at most one silent request before either the real user
or the attacker (whichever refreshes second) trips the reuse check and both are logged out — far
better than a static, indefinitely-reusable token.

**Logout**: `/logout` revokes the current session's refresh token(s) and clears the cookie.
`/logout-all` revokes every refresh token and session for the user — used after a password change
(automatic) and available as an explicit "log out everywhere" action.

## Security decisions

| Decision | Why |
|---|---|
| Passwords hashed with bcrypt (cost 12) | Industry-standard, deliberately slow, salted per-hash. |
| Refresh/verification/reset tokens stored as **HMAC-SHA256 hashes**, not plaintext | A DB read (backup leak, injection) yields no usable token — same principle as password hashing, applied to bearer secrets. |
| Refresh token in httpOnly cookie, access token in memory | Neither is reachable via `document.cookie` or `localStorage`/`sessionStorage`, which is what most XSS payloads target first. |
| Cookie scoped to `/api/auth`, `SameSite=Lax` | Limits which requests carry it (not sent to `/api/issues` etc.) and blocks the classic cross-site `<form>` POST CSRF vector; `Secure` is enforced in production. |
| Generic "Invalid credentials" for both bad username and bad password | Prevents username enumeration via response differences. |
| Same response for forgot-password on known vs. unknown email | Prevents email enumeration. |
| Account lockout after N failed attempts | Makes online password guessing impractical without needing a CAPTCHA. |
| Per-route-class rate limiting (general/auth/email) | `/login`, `/register`, `/refresh` get a much tighter limit than the general API; `/forgot-password` and `/resend-verification` get the tightest, since they trigger outbound email. |
| Custom Mongo-sanitization middleware | Strips `$`-prefixed/dotted keys from `req.body` before it can reach a Mongoose filter — verified against a literal `{"$gt": ""}` injection attempt in testing. Written in-house rather than via `express-mongo-sanitize` because that package mutates `req.query`, which Express 5 exposes as a getter-only property. |
| Helmet + strict CORS (single allowed origin, credentials required) | Standard secure-headers baseline; CORS only allows the configured frontend origin, and only with the origin explicitly present (not `*`, which is incompatible with credentialed requests anyway). |
| Zod validation replaces `req.body` with parsed output | Every field the controller sees has already been type-checked, trimmed, and defaulted — no controller re-validates. |
| Password reset revokes all sessions | If someone resets your password, whatever session existed before (possibly the attacker's, possibly stale) is guaranteed dead. |
| CSRF-ready architecture | `SameSite=Lax` is the baseline defense already in place; if the API ever needs `SameSite=None` (e.g. a separate-domain embed), the cookie infrastructure is centralized in one file (`refreshCookie.util.ts`), making it a single-point change to add a double-submit CSRF token. |

## API endpoints

All 16 requested endpoints are implemented under `/api/auth`. See `backend/src/routes/auth.routes.ts`
for the exact middleware chain (rate limiter → validator → controller) per route.

## Database schemas

Five models as specified: `User`, `RefreshToken`, `VerificationToken`, `PasswordResetToken`,
`Session`. Token models carry a MongoDB TTL index (`expireAfterSeconds: 0` on `expiresAt`) so expired
records are garbage-collected automatically — no cron job needed.

## Avatar storage

`storage.service.ts` defines a `StorageDriver` interface with two methods (`saveAvatar`,
`deleteAvatar`). The local driver (`STORAGE_DRIVER=local`, the default) writes to `uploads/avatars/`
and is served statically at `/uploads/avatars/...`. Switching to Cloudinary in production is: install
the `cloudinary` SDK, implement the same two methods against it, flip `STORAGE_DRIVER=cloudinary` —
no caller (the multer middleware, `userService`, or the frontend) changes.

## Known gap

`.env`'s `MONGODB_URI` points at an Atlas cluster that isn't reachable from this sandbox (the
egress IP isn't in its Network Access allowlist — same limitation noted in Phase 1). Every flow in
this phase was verified end-to-end, including real CORS/cookie behavior with an `Origin` header,
against a local `mongodb-memory-server` instance instead. Point `MONGODB_URI` at a reachable
database (local `mongod`, Docker, or an allowlisted Atlas cluster) to run it for real.
