# Phase 1 — Setup Guide

Every command actually run while scaffolding this repo, in order. Re-run these on a fresh clone.

## Prerequisites

- Node.js 20+ and npm
- A MongoDB connection string (local `mongod`, Docker, or Atlas)

## 1. Frontend

```bash
# Scaffold Next.js 15 with TypeScript, App Router, ESLint, src/ directory
npx create-next-app@latest frontend --typescript --eslint --app --src-dir --import-alias "@/*" --no-tailwind --use-npm

cd frontend

# Runtime dependencies
npm install bootstrap axios @tanstack/react-query @tanstack/react-query-devtools react-hook-form zod @hookform/resolvers socket.io-client

# Dev tooling
npm install -D prettier eslint-config-prettier @types/bootstrap @eslint/eslintrc

# Copy env template and fill in values
cp .env.example .env.local
```

Run it:

```bash
npm run dev        # http://localhost:3000
npm run build       # production build
npm run start        # serve the production build
npm run lint          # ESLint
npm run lint:fix       # ESLint with autofix
npm run format           # Prettier — write
npm run format:check      # Prettier — check only
npm run typecheck           # tsc --noEmit
```

## 2. Backend

```bash
mkdir backend && cd backend
npm init -y

# Runtime dependencies
npm install express mongoose dotenv cors helmet morgan cookie-parser

# Dev tooling
npm install -D typescript @types/node @types/express @types/cors @types/morgan @types/cookie-parser \
  nodemon ts-node eslint @eslint/js typescript-eslint eslint-config-prettier prettier \
  tsconfig-paths tsc-alias

# Copy env template and fill in values
cp .env.example .env
```

Run it:

```bash
npm run dev          # nodemon + ts-node, http://localhost:5000
npm run build         # tsc, then tsc-alias to rewrite @/ imports to relative paths
npm run start           # node dist/server.js (run build first)
npm run lint              # ESLint
npm run lint:fix           # ESLint with autofix
npm run format               # Prettier — write
npm run format:check          # Prettier — check only
npm run typecheck                # tsc --noEmit
```

Verify it's up:

```bash
curl http://localhost:5000/api/health
# {"success":true,"message":"Backend Running"}
```

## Environment variables

See [environment-variables.md](./environment-variables.md) for the full reference of what each
variable does and where it's consumed.
