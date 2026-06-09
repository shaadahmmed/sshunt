# Developer Guide — Scholarship Hunt

A full-stack scholarship discovery and application platform. Agencies post scholarships; students discover, match, and apply. External scholarships are scraped automatically. Alumni consult students via real-time chat.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Prerequisites](#prerequisites)
3. [Project Structure](#project-structure)
4. [Environment Setup](#environment-setup)
5. [Running the Project](#running-the-project)
6. [Common Commands](#common-commands)
7. [Database](#database)
8. [Code Quality](#code-quality)
9. [Architecture Overview](#architecture-overview)

---

## Tech Stack

### Backend (`apps/api/`)

| Concern              | Technology                              |
| -------------------- | --------------------------------------- |
| Runtime              | Node.js (ESM)                           |
| Language             | TypeScript 6                            |
| Dev runner           | `tsx watch`                             |
| Framework            | Express v5                              |
| ORM                  | Drizzle ORM                             |
| Database             | PostgreSQL                              |
| Cache / Queue broker | Redis                                   |
| Job queue            | BullMQ (cron jobs, scraping, async ops) |
| Auth                 | better-auth (RBAC + Organization plugin)|
| Real-time            | Socket.io                               |
| Validation           | Zod v4 + drizzle-zod                    |
| File upload          | Multer → Cloudinary                     |
| Email                | Nodemailer + React Email                |
| Env validation       | `@t3-oss/env-core`                      |
| Linter / Formatter   | Biome                                   |
| Package manager      | pnpm                                    |

### Frontend (`apps/web/`)

| Concern            | Technology                                     |
| ------------------ | ---------------------------------------------- |
| Language           | TypeScript                                     |
| Framework          | TanStack Start (React SSR, Cloudflare Workers) |
| Routing            | TanStack Router (file-based)                   |
| Data fetching      | TanStack Query                                 |
| Forms              | TanStack Form                                  |
| Client state       | TanStack Store                                 |
| Auth               | better-auth client (`better-auth/react`)       |
| UI components      | shadcn/ui (Radix UI primitives + Tailwind)     |
| Styling            | Tailwind CSS v4                                |
| Animations         | Motion (motion/react)                          |
| i18n               | Paraglide JS (inlang) — EN + BN                |
| Env validation     | `@t3-oss/env-core`                             |
| Linter / Formatter | Biome (tabs, double quotes)                    |
| Deployment         | Cloudflare Workers (via wrangler)              |
| Package manager    | pnpm                                           |

### Shared (`packages/shared/`)

TypeScript types and enums consumed by both `apps/api` and `apps/web`. Always build this package before the apps — Turborepo handles the order automatically.

---

## Prerequisites

Install these before doing anything else:

| Tool       | Version  | Install                              |
| ---------- | -------- | ------------------------------------ |
| Node.js    | ≥ 20     | [nodejs.org](https://nodejs.org)     |
| pnpm       | ≥ 9      | `npm install -g pnpm`                |
| Docker     | any      | [docker.com](https://docker.com)     |
| Git        | any      | [git-scm.com](https://git-scm.com)  |

Docker is required to run PostgreSQL and Redis locally. No manual database installation needed.

---

## Project Structure

```text
monorepo/
├── apps/
│   ├── api/          Express v5 backend — REST API, Socket.io, BullMQ jobs
│   └── web/          TanStack Start frontend — deployed to Cloudflare Workers
├── packages/
│   ├── shared/       Shared types and enums (consumed by both apps)
│   └── tsconfig/     Shared TypeScript base configs
├── docs/
│   └── features/     Feature documentation (one file per domain)
├── biome.json        Root Biome config (applies to all workspaces)
├── turbo.json        Turborepo task pipeline
├── pnpm-workspace.yaml
└── compose.run.yml   Docker Compose — Postgres + Redis for local dev
```

### API internal structure

```text
apps/api/src/
├── app/            Feature modules (one folder per domain)
│   ├── agency/
│   ├── onboarding/
│   ├── scholarship/
│   ├── applications/
│   ├── notifications/
│   ├── chat/
│   ├── admin/
│   └── user/
├── db/
│   ├── index.ts    Drizzle client (pg Pool)
│   └── schema/     One file per domain entity
├── jobs/           BullMQ queue definitions and workers
├── sockets/        Socket.io namespaces and event handlers
├── lib/
│   ├── auth.ts     better-auth server instance
│   ├── redis.ts    Redis client
│   ├── cloudinary.ts
│   ├── multer.ts
│   └── email.ts
├── middleware/
│   ├── auth.middleware.ts      requireAuth
│   ├── role.middleware.ts      requirePermission
│   ├── validate.middleware.ts  Zod request validation
│   └── error.middleware.ts     Central error handler
├── app.ts          Express app + route registration
├── server.ts       HTTP server entry point
└── env.ts          Validated env vars
```

Each feature module follows this pattern:

```text
<feature>/
├── <feature>.route.ts       Express router
├── <feature>.controller.ts  Thin request/response handlers
├── <feature>.service.ts     Business logic, DB queries
└── <feature>.schema.ts      Zod validation schemas
```

### Web internal structure

```text
apps/web/src/
├── routes/         File-based routes (TanStack Router)
│   ├── __root.tsx  Root layout (ThemeProvider, Toaster, devtools)
│   ├── index.tsx   Landing page (/)
│   ├── auth/       Login, signup, verify, reset
│   ├── _protected/ Auth-guarded pages (home, onboarding)
│   ├── agency/     Agency dashboard, scholarships, applications
│   └── admin/      Admin dashboard, agencies, users, scholarships
├── components/
│   ├── ui/         shadcn/ui primitives — do not edit manually
│   ├── layout/     Sidebar, AgencyLayout, AdminSidebar
│   ├── landing/    Landing page sections
│   └── form/       Reusable form field components
├── features/       Feature-scoped components (domain-specific)
├── hooks/          Custom React hooks
├── queries/        TanStack Query files — one per feature domain
├── lib/
│   ├── auth-client.ts  better-auth client singleton
│   ├── utils.ts        Shared utilities (cn, etc.)
│   └── types.ts        Shared TypeScript types
└── env.ts          Validated env vars
```

---

## Environment Setup

### 1. Clone and install

```bash
git clone <repo-url>
cd monorepo
pnpm install
```

### 2. Configure the API

```bash
cp apps/api/.env.example apps/api/.env
```

Open `apps/api/.env` and fill in:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/scholarship_hunt

# Auth (better-auth)
BETTER_AUTH_SECRET=change-me-to-a-random-32-char-string   # min 32 chars
BETTER_AUTH_URL=http://localhost:3000

# CORS — comma-separated allowed origins
ORIGIN=http://localhost:4000

# Email (Nodemailer — Gmail OAuth2)
EMAIL_ADDRESS=your-gmail@gmail.com
EMAIL_CLIENT_ID=your-google-oauth-client-id
EMAIL_CLIENT_SECRET=your-google-oauth-client-secret
EMAIL_REFRESH_TOKEN=your-google-refresh-token

# Google Social Login
OAUTH_CLIENT_ID=your-google-oauth-client-id
OAUTH_CLIENT_SECRET=your-google-oauth-client-secret

# Cloudinary (file uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Redis
REDIS_URL=redis://localhost:6379

# Scraper secret (used by GitHub Actions cron)
SCRAPER_SECRET=change-me-to-a-random-secret
```

To generate a secure `BETTER_AUTH_SECRET`:

```bash
openssl rand -base64 32
```

### 3. Configure the web app

```bash
cp apps/web/.env.example apps/web/.env
```

Open `apps/web/.env` and fill in:

```env
VITE_APP_BASE_URL=http://localhost:3000     # API URL
VITE_APP_CLIENT_URL=http://localhost:4000   # Frontend URL
VITE_APP_TITLE=Scholarship Hunt
JWT_SECRET=change-me-to-a-random-32-char-string
```

### 4. Start Docker (Postgres + Redis)

```bash
pnpm --filter=api docker:up
```

This starts a PostgreSQL instance on port `5432` and Redis on port `6379` using the `compose.run.yml` at the repo root.

### 5. Run database migrations

```bash
pnpm --filter=api db:migrate
```

This applies all pending Drizzle migrations to the local database.

---

## Running the Project

### Option A — One command (recommended for first-time setup)

From `apps/api/`:

```bash
pnpm dev:setup
```

This runs: `git pull → pnpm install → docker:up → db:migrate → dev` in sequence.

### Option B — Manual (after first-time setup)

```bash
# From the monorepo root — runs api + web in parallel via Turborepo
pnpm dev
```

Or run each app individually:

```bash
pnpm --filter=api dev    # API on http://localhost:3000
pnpm --filter=web dev    # Web on http://localhost:4000
```

### Verify it's running

| Service        | URL                         |
| -------------- | --------------------------- |
| API health     | http://localhost:3000/health |
| API auth check | http://localhost:3000/api/auth/ok |
| Web app        | http://localhost:4000        |
| Email previews | http://localhost:3001 (run `pnpm --filter=api email`) |
| DB GUI         | `pnpm --filter=api db:studio` (Drizzle Studio) |

---

## Common Commands

Run from the **monorepo root** unless otherwise noted.

```bash
# Install all dependencies
pnpm install

# Run everything in dev mode
pnpm dev

# Build all apps
pnpm build

# Lint + format check across the entire monorepo
pnpm check

# Run a command in a specific app
pnpm --filter=api <command>
pnpm --filter=web <command>

# Run a command in packages/shared
pnpm --filter=@scholarship-hunt/shared <command>
```

### API commands

```bash
pnpm --filter=api dev           # tsx watch → http://localhost:3000
pnpm --filter=api build         # tsc compile → dist/
pnpm --filter=api start         # run compiled output
pnpm --filter=api docker:up     # start Postgres + Redis
pnpm --filter=api db:generate   # generate Drizzle migrations from schema changes
pnpm --filter=api db:migrate    # apply pending migrations
pnpm --filter=api db:studio     # open Drizzle Studio (DB GUI)
pnpm --filter=api email         # preview email templates → http://localhost:3001
pnpm --filter=api auth:generate # regenerate src/db/schema/auth.ts
```

### Web commands

```bash
pnpm --filter=web dev       # dev server → http://localhost:4000
pnpm --filter=web build     # production build
pnpm --filter=web preview   # preview production build locally
pnpm --filter=web deploy    # build + deploy to Cloudflare Workers
pnpm --filter=web test      # run Vitest tests
pnpm --filter=web check     # Biome lint + format check
pnpm --filter=web cf-typegen # regenerate Cloudflare Workers types
```

---

## Database

- **ORM:** Drizzle ORM with a `pg` pool connection
- **Schema files:** `apps/api/src/db/schema/` — one file per domain entity
- **Migrations:** `apps/api/drizzle/` — auto-generated, never hand-edit

### Schema change workflow

1. Edit a schema file in `apps/api/src/db/schema/`
2. Generate a migration: `pnpm --filter=api db:generate`
3. Review the generated SQL in `apps/api/drizzle/`
4. Apply it: `pnpm --filter=api db:migrate`

Never modify migration files after they have been applied to any shared environment.

---

## Code Quality

A single [Biome](https://biomejs.dev) config at the repo root (`biome.json`) covers all workspaces.

**Formatting rules:** tabs, double quotes, trailing commas.

**Run before every commit:**

```bash
pnpm check      # lint + format check (reports issues)
```

**Auto-fix formatting:**

```bash
pnpm --filter=api check --write
pnpm --filter=web check --write
```

CI will fail if Biome reports any issues. Never install Prettier or ESLint — Biome replaces both.

---

## Architecture Overview

```text
Browser / Cloudflare Workers
        │
        │  HTTP / WebSocket
        ▼
  Express v5 API (port 3000)
        │
        ├── better-auth        — session, RBAC, OAuth
        ├── Socket.io          — real-time chat + notifications
        ├── BullMQ             — background jobs, scraping
        ├── Drizzle ORM ──────► PostgreSQL (port 5432)
        └── Redis client ─────► Redis (port 6379)
                                   ▲
                              BullMQ + Socket.io adapter
```

### Auth model

Better-auth handles all authentication. No custom JWT or session logic exists.

| Role            | Description                                      |
| --------------- | ------------------------------------------------ |
| `user`          | Students — discover and apply to scholarships    |
| `agency-admin`  | Agency owners — post scholarships (after approval) |
| `agency-moderator` | Agency team member — manage applications      |
| `admin`         | Platform administrator — approve agencies, moderate content |

Agencies are modelled as better-auth **Organizations**. Every agency-scoped operation is verified against org membership.

### API route prefixes

| Prefix                  | Module                                       |
| ----------------------- | -------------------------------------------- |
| `/api/auth/*`           | better-auth (handled directly, not a router) |
| `/api/user`             | User profile                                 |
| `/api/onboarding`       | Student onboarding                           |
| `/api/agency-onboarding`| Agency onboarding                            |
| `/api/agency`           | Agency management                            |
| `/api/scholarships`     | Scholarship CRUD, browse, apply              |
| `/api/applications`     | Application tracking                         |
| `/api/notifications`    | In-app notifications                         |
| `/api/chat`             | Chat conversations and messages              |
| `/api/admin`            | Admin — users, agencies, audit logs          |
| `/api/health`           | Health check                                 |

### Frontend routing

TanStack Router uses file-based routing under `apps/web/src/routes/`. The router auto-generates `routeTree.gen.ts` — never edit that file manually.

Key layout routes:

| File                    | Purpose                                           |
| ----------------------- | ------------------------------------------------- |
| `__root.tsx`            | Root (ThemeProvider, Toaster, QueryClient)        |
| `_protected.tsx`        | Auth guard — redirects unauthenticated users      |
| `auth.tsx`              | Auth layout (login, signup, verify, reset)        |
| `agency.tsx`            | Agency dashboard layout                           |
| `admin.tsx`             | Admin dashboard layout (admin role only)          |

---

## CI / CD

Two GitHub Actions workflows in `.github/workflows/`:

**`ci.yml`** — runs on every push and PR to `main`:
1. Biome lint + format check
2. TypeScript build
3. Vitest tests
4. `pnpm audit` (security — non-blocking)
5. Trivy filesystem vulnerability scan

**`deploy.yml`** — runs on push to `main` after CI passes:
1. `migrate` job — runs `pnpm --filter=api db:migrate` against production DB
2. `deploy-frontend` job — deploys web to Cloudflare Workers

---

## Useful Links

| Resource            | Location                                     |
| ------------------- | -------------------------------------------- |
| Feature docs        | `docs/features/` — one file per domain       |
| API CLAUDE.md       | `apps/api/CLAUDE.md`                         |
| Web CLAUDE.md       | `apps/web/CLAUDE.md`                         |
| Build tracker       | `apps/api/TRACKER.md`, `apps/web/TRACKER.md` |
| better-auth docs    | https://better-auth.com/docs                 |
| TanStack docs       | https://tanstack.com                         |
| Drizzle ORM docs    | https://orm.drizzle.team                     |
| Biome docs          | https://biomejs.dev                          |
