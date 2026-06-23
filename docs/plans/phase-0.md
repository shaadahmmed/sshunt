# Implementation Plan — Phase 0: Scaffold

## What we are building

A wired, runnable monorepo skeleton with no product features. When Phase 0 is done, `pnpm dev` from repo root starts an Express+tRPC API and a TanStack Start web app, both talking to each other at the type level, both importing from `@scholarship-hunt/shared`, Prisma connected to Postgres via Docker, and `pnpm check` (Biome) passing clean across all files. No auth, no domain entities, no UI beyond a bare page.

---

## Language

- **"empty Express+tRPC server"** — Express app with one mounted `/trpc` endpoint and a single `health.ping` procedure returning `{ status: "ok" }`. Not literally zero code — just zero features.
- **"packages/shared and packages/tsconfig resolve"** — `import { SHARED_VERSION } from "@scholarship-hunt/shared"` compiles and runs successfully from both `apps/api` and `apps/web`.
- **"Prisma connects"** — `prisma migrate dev` completes without error, confirming `DATABASE_URL` points at a live Postgres container.
- **"pnpm dev boots"** — a single `pnpm dev` from repo root starts both the API (port 3000) and the web app (port 4000), both listening, with no errors.

---

## Decisions

| Decision | Choice | Reason |
| --- | --- | --- |
| tRPC version | **v11** | Current; improved type inference; used in TanStack Start examples |
| `packages/shared` resolution | **Source-first** (`./src/index.ts`) | No compile step or watch process needed; `tsx` and Vite handle TS natively |
| TypeScript `moduleResolution` | **`Bundler`** everywhere | No fake `.js` extensions; consistent across API (`tsx`) and web (Vite/Vinxi) |
| Turborepo format | **v2 (`tasks` key)** | v1 is end-of-life |
| App package naming | **`@scholarship-hunt/api`**, **`@scholarship-hunt/web`** | Consistent namespace with `@scholarship-hunt/shared` |
| Biome script name | **`pnpm check`** | Matches `docs/07-conventions.md` and existing CI workflow |
| Phase 0 Prisma model | **One `Ping` model** | Gives migration something real to create; confirms full DB round-trip |
| tRPC client in web | **Vanilla `createTRPCClient`** only | React Query integration deferred to Phase 3+ when data fetching starts |

---

## Full Folder Tree

Every file Phase 0 creates:

```text
monorepo/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma          ← datasource + generator + Ping model
│   │   │   └── migrations/            ← created by prisma migrate dev
│   │   ├── src/
│   │   │   ├── lib/
│   │   │   │   └── trpc.ts            ← initTRPC, exports router + publicProcedure
│   │   │   ├── routers/
│   │   │   │   ├── health-router.ts   ← health.ping procedure
│   │   │   │   └── index.ts           ← appRouter + AppRouter type export
│   │   │   └── index.ts               ← Express app, mounts /trpc, listens on PORT
│   │   ├── .env                       ← DATABASE_URL, PORT (gitignored)
│   │   ├── .env.example               ← template, committed
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/
│       ├── src/
│       │   ├── lib/
│       │   │   └── trpc.ts            ← createTRPCClient<AppRouter>, proves type flow
│       │   ├── routes/
│       │   │   ├── __root.tsx         ← TanStack Router root route
│       │   │   └── index.tsx          ← index route, imports shared placeholder
│       │   ├── router.tsx             ← TanStack Router setup
│       │   ├── client.tsx             ← hydrate entry
│       │   └── server.tsx             ← server-render entry
│       ├── app.config.ts              ← TanStack Start / Vinxi config
│       ├── package.json
│       └── tsconfig.json
├── packages/
│   ├── shared/
│   │   ├── src/
│   │   │   ├── schemas/               ← empty dir, Zod schemas land here Phase 1+
│   │   │   ├── types/                 ← empty dir, inferred type re-exports land here
│   │   │   └── index.ts               ← exports SHARED_VERSION placeholder
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── tsconfig/
│       ├── base.json                  ← strict settings, no module/target/lib
│       ├── node.json                  ← extends base, ES2022, ESNext, Bundler resolution
│       ├── bundler.json               ← extends base, same + DOM libs + jsx react-jsx + noEmit
│       └── package.json               ← exports ./base.json, ./node.json, ./bundler.json
├── compose.yml                        ← Postgres 16-alpine service
├── .gitignore                         ← node_modules, dist, .env, .vinxi, .output
├── biome.json                         ← tabs, double quotes, trailing commas
├── turbo.json                         ← v2 tasks: build, dev, typecheck
├── pnpm-workspace.yaml                ← packages: ["apps/*", "packages/*"]
└── package.json                       ← root scripts + devDependencies (biome, turbo)
```

---

## File Contents

### Root `package.json`

```json
{
  "name": "scholarship-hunt",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "dev":        "turbo dev",
    "build":      "turbo build",
    "check":      "biome check .",
    "format":     "biome format --write .",
    "typecheck":  "turbo typecheck",
    "docker:up":  "docker compose up -d",
    "docker:down": "docker compose down"
  },
  "devDependencies": {
    "@biomejs/biome": "^1.9",
    "turbo": "^2.5"
  }
}
```

### `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### `turbo.json`

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".vinxi/**", ".output/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "typecheck": {
      "dependsOn": ["^typecheck"],
      "outputs": []
    }
  }
}
```

`check` is not a Turbo task — Biome runs at root level over the whole tree via the root `package.json` script directly.

### `biome.json`

```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": { "enabled": true },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "suspicious": { "noExplicitAny": "error" }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "tab",
    "lineWidth": 100
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "trailingCommas": "all"
    }
  }
}
```

### `packages/tsconfig/package.json`

```json
{
  "name": "@scholarship-hunt/tsconfig",
  "version": "0.0.1",
  "private": true,
  "exports": {
    "./base.json":    "./base.json",
    "./node.json":    "./node.json",
    "./bundler.json": "./bundler.json"
  }
}
```

### `packages/tsconfig/base.json`

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

### `packages/tsconfig/node.json`

```json
{
  "extends": "./base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022"],
    "outDir": "dist"
  }
}
```

### `packages/tsconfig/bundler.json`

```json
{
  "extends": "./base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "noEmit": true
  }
}
```

### `packages/shared/package.json`

```json
{
  "name": "@scholarship-hunt/shared",
  "version": "0.0.1",
  "private": true,
  "exports": {
    ".": "./src/index.ts"
  },
  "dependencies": {
    "zod": "^3.23"
  },
  "devDependencies": {
    "@scholarship-hunt/tsconfig": "workspace:*",
    "typescript": "^5.5"
  }
}
```

### `packages/shared/tsconfig.json`

```json
{
  "extends": "@scholarship-hunt/tsconfig/bundler.json",
  "compilerOptions": { "rootDir": "src" },
  "include": ["src/**/*"]
}
```

### `packages/shared/src/index.ts`

```ts
// Placeholder — real Zod schemas added in Phase 1+
export const SHARED_VERSION = "0.0.1"
```

### `apps/api/package.json`

```json
{
  "name": "@scholarship-hunt/api",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "dev":         "tsx watch src/index.ts",
    "build":       "tsc",
    "typecheck":   "tsc --noEmit",
    "db:migrate":  "prisma migrate dev",
    "db:push":     "prisma db push",
    "db:generate": "prisma generate",
    "db:studio":   "prisma studio"
  },
  "dependencies": {
    "@scholarship-hunt/shared": "workspace:*",
    "@trpc/server": "^11.0",
    "express": "^5.0",
    "zod": "^3.23",
    "@prisma/client": "^5.22"
  },
  "devDependencies": {
    "@scholarship-hunt/tsconfig": "workspace:*",
    "@types/express": "^5.0",
    "prisma": "^5.22",
    "tsx": "^4.19",
    "typescript": "^5.5"
  }
}
```

### `apps/api/tsconfig.json`

```json
{
  "extends": "@scholarship-hunt/tsconfig/node.json",
  "compilerOptions": { "rootDir": "src", "outDir": "dist" },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `apps/api/.env.example`

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/scholarship_hunt"
PORT=3000
```

### `apps/api/prisma/schema.prisma`

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// Phase 0 placeholder — proves migration works.
// Removed when Better Auth generates the auth schema in Phase 1.
model Ping {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
}
```

### `apps/api/src/lib/trpc.ts`

```ts
import { initTRPC } from "@trpc/server"

const t = initTRPC.create()

export const router = t.router
export const publicProcedure = t.procedure
```

### `apps/api/src/routers/health-router.ts`

```ts
import { z } from "zod"
import { router, publicProcedure } from "../lib/trpc"

export const healthRouter = router({
  ping: publicProcedure
    .output(z.object({ status: z.literal("ok") }))
    .query(() => ({ status: "ok" as const })),
})
```

### `apps/api/src/routers/index.ts`

```ts
import { router } from "../lib/trpc"
import { healthRouter } from "./health-router"

export const appRouter = router({
  health: healthRouter,
})

export type AppRouter = typeof appRouter
```

### `apps/api/src/index.ts`

```ts
import express from "express"
import { createExpressMiddleware } from "@trpc/server/adapters/express"
import { appRouter } from "./routers"

const app = express()
const PORT = process.env.PORT ?? 3000

app.use("/trpc", createExpressMiddleware({ router: appRouter }))

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})
```

### `apps/web/package.json`

```json
{
  "name": "@scholarship-hunt/web",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "dev":       "vinxi dev",
    "build":     "vinxi build",
    "start":     "vinxi start",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@scholarship-hunt/shared": "workspace:*",
    "@tanstack/start": "^1.0",
    "@tanstack/react-router": "^1.0",
    "@trpc/client": "^11.0",
    "react": "^19.0",
    "react-dom": "^19.0"
  },
  "devDependencies": {
    "@scholarship-hunt/api": "workspace:*",
    "@scholarship-hunt/tsconfig": "workspace:*",
    "@types/react": "^19.0",
    "@types/react-dom": "^19.0",
    "typescript": "^5.5"
  }
}
```

`@scholarship-hunt/api` is a **devDependency only** — the web app never runs API code at runtime. It is there solely for `import type { AppRouter }`.

### `apps/web/tsconfig.json`

```json
{
  "extends": "@scholarship-hunt/tsconfig/bundler.json",
  "compilerOptions": { "rootDir": "src" },
  "include": ["src/**/*", "app.config.ts"]
}
```

### `apps/web/app.config.ts`

```ts
import { defineConfig } from "@tanstack/start/config"

export default defineConfig({
  server: { preset: "node-server" },
})
```

### `apps/web/src/lib/trpc.ts`

```ts
import type { AppRouter } from "@scholarship-hunt/api"
import { createTRPCClient, httpBatchLink } from "@trpc/client"

export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "http://localhost:3000/trpc" })],
})
```

### `apps/web/src/routes/index.tsx`

```tsx
import { SHARED_VERSION } from "@scholarship-hunt/shared"
import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/")({
  component: () => <div>Scholarship Hunt — shared@{SHARED_VERSION}</div>,
})
```

### `compose.yml`

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: scholarship_hunt
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

---

## Scaffolding Order

Write and install in this exact sequence:

1. Root configs — `pnpm-workspace.yaml`, root `package.json`, `turbo.json`, `biome.json`, `.gitignore`
2. `packages/tsconfig` — `package.json` + three JSON configs
3. `packages/shared` — `package.json`, `tsconfig.json`, `src/index.ts`
4. `apps/api` — all files including `prisma/schema.prisma`
5. `apps/web` — all files
6. `compose.yml` at root
7. `apps/api/.env` — copy from `.env.example`, fill in values
8. `pnpm install` from repo root
9. `docker compose up -d`
10. `pnpm --filter=api db:migrate` — name the migration `init`
11. `pnpm dev` from root

---

## Verification Checklist

| Criterion | How to verify |
| --- | --- |
| `pnpm dev` boots API | Terminal shows `API listening on http://localhost:3000` |
| `pnpm dev` boots web | Vinxi dev server on `http://localhost:4000` |
| tRPC wiring works | `curl http://localhost:3000/trpc/health.ping` returns `{"result":{"data":{"status":"ok"}}}` |
| Prisma connects | `prisma migrate dev` completed; `Ping` table visible in `prisma studio` |
| `packages/shared` resolves from API | API starts without import errors |
| `packages/shared` resolves from web | Page renders `shared@0.0.1` |
| `AppRouter` type flows to web | `tsc --noEmit` in `apps/web` passes with no errors |
| `pnpm check` passes | `biome check .` exits 0 |

---

## Assumptions

- Docker Desktop is running; `docker compose up -d` will start Postgres on port 5432.
- pnpm v9+ is installed globally.
- The `apps/web` TanStack Start boilerplate (`router.tsx`, `__root.tsx`, `client.tsx`) follows the standard TanStack Start v1 file structure — exact boilerplate content pulled from the official starter pattern at scaffold time.
- The `.github/workflows/` files already in the repo reference `pnpm --filter=api db:migrate` and `pnpm check` — both align with this plan and require no changes.
