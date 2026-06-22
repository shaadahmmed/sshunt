# Backend — Scholarship Hunt

A scholarship discovery and application platform. Agencies post scholarships and blogs; students discover, match, and apply. External scholarships are scraped automatically. Alumni consult students via real-time chat.

Feature docs live in [`docs/features/`](../../docs/features/) at the monorepo root — **docs are the source of truth. Existing code may not yet match the plan.**

- Unified feature docs (API + web combined): [`docs/features/`](../../docs/features/) — one file per domain
- App-specific architecture and DB docs: [`docs/`](./docs/) — architecture, database, recommendations, email templates
- Build progress, known bugs, deferred decisions: [`TRACKER.md`](./TRACKER.md) — updated automatically as phases complete

---

## Stack

| Concern              | Technology                              |
| -------------------- | --------------------------------------- |
| Runtime              | Node.js ESM                             |
| Language             | TypeScript 6                            |
| Dev runner           | `tsx watch`                             |
| Framework            | Express v5                              |
| ORM                  | Drizzle ORM                             |
| Database             | PostgreSQL (`pg` pool)                  |
| Cache / Queue broker | Redis (BullMQ)                          |
| Job queue            | BullMQ (cron jobs, scraping, async ops) |
| Auth                 | better-auth                             |
| Multi-tenancy        | better-auth Organization plugin         |
| Access control       | better-auth RBAC                        |
| Real-time            | Socket.io                               |
| Validation           | Zod v4 · drizzle-zod                    |
| File upload          | Multer → Cloudinary                     |
| Email                | Nodemailer + React Email                |
| Env validation       | `@t3-oss/env-core`                      |
| Linter / Formatter   | Biome                                   |
| Package manager      | pnpm                                    |

---

## Commands

```text
# One-command setup for frontend devs (or anyone starting fresh)
pnpm dev:setup      # git pull → pnpm install → docker:up → db:migrate → dev

# Individual commands
pnpm dev            # start dev server (tsx watch) → http://localhost:3000
pnpm build          # tsc compile → dist/
pnpm start          # run compiled output

pnpm db:generate    # generate Drizzle migrations from schema changes
pnpm db:migrate     # apply pending migrations
pnpm db:studio      # open Drizzle Studio (DB GUI)
pnpm auth:generate  # regenerate src/db/schema/auth.ts from the better-auth config
pnpm docker:up      # start local Postgres + Redis via Docker Compose

pnpm email          # preview React Email templates → http://localhost:3001
```

---

## Project Structure

```text
src/
├── app/                    Feature modules (one folder per domain)
│   ├── admin/              Platform admin (stats, agencies, users, audit logs)
│   ├── agency/
│   ├── agency-onboarding/  Agency onboarding (separate flow)
│   ├── agency-blogs/       Blog authoring for agencies (to be built)
│   ├── alumni/             Alumni directory and profile
│   ├── applications/
│   ├── blogs/              Public blog discovery for students (to be built)
│   ├── chat/
│   ├── onboarding/         Student onboarding
│   ├── recommendations/    Scholarship recommendation engine
│   ├── scholarship/
│   ├── scraper/            Scraper source management and trigger
│   ├── team/               Agency moderator management
│   ├── upload/             Generic file upload endpoint
│   └── user/
├── db/
│   ├── index.ts            Drizzle client (pg Pool)
│   └── schema/             One file per domain entity
├── jobs/                   BullMQ queue definitions and workers
├── sockets/                Socket.io namespaces and event handlers
├── lib/
│   ├── auth.ts             better-auth server instance
│   ├── auth-options/       better-auth plugin config (org, rbac, etc.)
│   ├── redis.ts            Redis client (shared by BullMQ + Socket.io adapter)
│   ├── cloudinary.ts       Cloudinary client
│   ├── multer.ts           Multer upload config
│   └── email.ts            Nodemailer transport
├── middleware/
│   ├── auth.middleware.ts      requireAuth — attaches req.user / req.session
│   ├── role.middleware.ts      requirePermission(permission)
│   ├── validate.middleware.ts  Zod request validation
│   └── error.middleware.ts     Central error handler
├── helper/                 Shared utility functions
├── types/                  Shared TypeScript types
├── app.ts                  Express app + Socket.io setup, route registration
├── server.ts               HTTP server entry point (port 3000)
└── env.ts                  Validated env vars via @t3-oss/env-core
```

**Each feature module follows this pattern:**

```text
<feature>/
├── <feature>.route.ts       Express router
├── <feature>.controller.ts  Thin request/response handlers
├── <feature>.service.ts     Business logic, DB queries
└── <feature>.schema.ts      Zod validation schemas
```

---

## API Routes

> Routes are **not final** — full route design is in `docs/`. This table is a rough map only.

| Prefix                   | Module                                                   |
| ------------------------ | -------------------------------------------------------- |
| `/api/auth/*`            | better-auth (handled directly, not a router)             |
| `/api/health`            | Health check                                             |
| `/api/onboarding`        | Student onboarding (personal info, education, GPA)       |
| `/api/agency-onboarding` | Agency onboarding (profile, docs upload)                 |
| `/api/agency`            | Agency management                                        |
| `/api/team`              | Agency moderator management                              |
| `/api/scholarships`      | Scholarship CRUD, browse, apply                          |
| `/api/applications`      | Application tracking and step management                 |
| `/api/recommendations`   | Scholarship recommendations for the current user         |
| `/api/alumni`            | Alumni directory and profile                             |
| `/api/chat`              | Chat conversations and messages                          |
| `/api/scraper`           | Scraper source management and manual trigger             |
| `/api/user`              | User profile                                             |
| `/api/admin`             | Platform admin — stats, agencies, users, audit logs      |
| `/api/agency/blogs`      | Blog authoring for agencies (to be built)                |
| `/api/blogs`             | Public blog discovery for students (to be built)         |

> `/api/scholarship` (singular) is a leftover duplicate — do not add routes to it. Merge into `/api/scholarships` when touching that code.

---

## Auth, Multi-tenancy & RBAC

**Everything auth and access-control related is handled exclusively by better-auth. No custom JWT, no custom session logic.**

### better-auth plugins in use

| Plugin                   | Purpose                                                        |
| ------------------------ | -------------------------------------------------------------- |
| Organization             | Agency multi-tenancy — each agency is an org                   |
| RBAC                     | Role-based access control via `createAccessControl`            |
| Email verification       | Built-in email verify flow                                     |
| Password reset           | Built-in forgot/reset flow                                     |

### Agency as Organization

Agencies are modelled as better-auth **Organizations**. This gives us member management, email invitations, and org-scoped roles for free.

| better-auth concept | Platform concept   |
| ------------------- | ------------------ |
| Organization        | Agency             |
| Owner               | agency-admin       |
| Member (custom role)| agency-moderator   |

- Agency is created by the agency-admin during signup.
- Agency-admin is the only one who can invite moderators (better-auth invitation flow — email invite link).
- All agency-scoped operations are verified against org membership.
- **Admin must approve an agency before it becomes active.** Until approved, the agency cannot post scholarships or take any action.

### System Roles

| Role                | Description                                   | Status                   |
| ------------------- | --------------------------------------------- | ------------------------ |
| `user`              | Student — browses and applies to scholarships | Active                   |
| `agency-admin`      | Org owner — full control of their agency      | Active                   |
| `agency-moderator`  | Org member — limited agency control           | Active                   |
| `admin`             | Full system access                            | Active                   |

### Permissions (WIP — moderator boundary to be finalized in docs)

| Resource               | user           | agency-moderator                      | agency-admin                                   | admin                    |
| ---------------------- | -------------- | ------------------------------------- | ---------------------------------------------- | ------------------------ |
| scholarship            | read           | create · read · update                | create · read · update · delete · publish      | all                      |
| scholarshipApplication | create · read  | read · update                         | read · update                                  | all                      |
| agency                 | —              | read                                  | read · update                                  | read · update · verify   |
| team (agency members)  | —              | —                                     | invite · remove                                | all                      |
| user                   | —              | —                                     | —                                              | read · update · ban      |
| blog                   | read           | create · read · update                | create · read · update · delete · publish      | all                      |

### Middleware usage

```ts
// Protect a route — attaches req.user and req.session
router.use(requireAuth)

// Check permission after requireAuth
router.post('/', requirePermission({ scholarship: ['create'] }), controller)

// Type controllers that require auth
import type { AuthenticatedRequest } from '@/middleware/auth.middleware'
```

---

## Real-time (Socket.io)

Socket.io handles two concerns: **chat** and **in-app notifications**.

- Socket.io is initialized in `app.ts` and attached to the HTTP server.
- All handlers live in `src/sockets/` organized by namespace.
- Authentication on connect: validate better-auth session from the socket handshake.
- Redis adapter is used so Socket.io works across multiple server instances.

**Namespaces:**

| Namespace         | Purpose                              |
| ----------------- | ------------------------------------ |
| `/chat`           | Alumni ↔ student real-time messaging |
| `/notifications`  | Push in-app notifications to clients |

---

## Job Queue (BullMQ)

BullMQ handles all async and scheduled work. All queue and worker definitions live in `src/jobs/`.

**Queues:**

| Queue              | Purpose                                        |
| ------------------ | ---------------------------------------------- |
| `scraper`          | Cron-triggered scholarship scraping per source |
| `email`            | Async email sending (avoid blocking requests)  |
| `notification`     | Async in-app notification creation + delivery  |

- Scraper sources (websites) are stored in the DB and loaded at job time.
- Scraped scholarships are stored with `type: 'external'`, `source_url`, and `scraped_at`.
- Deduplication on re-scrape: match on `source_url` + `external_id` or URL hash.

---

## File Uploads (Cloudinary)

All uploads go through Multer → Cloudinary. Organize files by purpose using Cloudinary folders:

| Folder                          | Content                          |
| ------------------------------- | -------------------------------- |
| `scholarship-hunt/agencies/`    | Agency verification documents    |
| `scholarship-hunt/scholarships/`| Scholarship cover images/assets  |
| `scholarship-hunt/applications/`| Documents submitted per app step |
| `scholarship-hunt/chat/`        | Files shared in alumni chat      |
| `scholarship-hunt/blogs/`       | Blog cover images                |

---

## Notifications

Two delivery channels, always sent together:

| Channel    | Transport                                              |
| ---------- | ------------------------------------------------------ |
| Email      | Nodemailer + React Email templates                     |
| In-app     | Socket.io `/notifications` + DB record for persistence |

Notification records are stored in the DB so users can view history even when offline.

---

## Error Handling

All errors flow through the central `errorMiddleware` in `src/middleware/error.middleware.ts`.

**Throw errors from anywhere (controllers, services, middleware):**

```ts
import createHttpError from 'http-errors'

next(createHttpError.NotFound('Scholarship not found'))
next(createHttpError.Unauthorized())
next(createHttpError.Forbidden('Access denied'))
next(createHttpError.BadRequest('Invalid input'))
next(createHttpError(409, 'Already exists'))
```

Never call `res.status(...).json(...)` for errors — always `next(createHttpError(...))`.

**Error response shape:**

```json
{
  "error": {
    "status": 404,
    "message": "Scholarship not found"
  }
}
```

**Validation errors** are handled automatically by `validate` middleware — returns `400` with a `details` array of Zod issues. Do not duplicate validation in controllers.

---

## Success Response Shape

All successful responses follow this shape for consistency:

```json
{
  "data": { },
  "message": "Scholarship created successfully"
}
```

For lists:

```json
{
  "data": [ ],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20
  },
  "message": "Scholarships fetched successfully"
}
```

---

## Database Conventions

- **Naming:** snake_case for all table and column names (Drizzle default).
- **Primary keys:** `id` using `uuid` or `cuid` — decided per table in docs.
- **Timestamps:** Every table has `created_at` and `updated_at` (auto-managed).
- **Soft deletes:** Agencies, scholarships, applications, and messages use `deleted_at` (nullable timestamp) instead of hard deletes. Query with `where(isNull(table.deletedAt))` by default.
- **Schema files:** One file per domain in `src/db/schema/`. All exported from `src/db/schema/index.ts`.
- **Auth schema:** `src/db/schema/auth.ts` is the Drizzle schema for all better-auth tables (`user`, `session`, `account`, etc.). Run `pnpm auth:generate` whenever auth plugins change — it overwrites this file from the live better-auth config. Drizzle migrations read from this file, not from any separate generated file.
- **DB schema is being designed from scratch** based on `docs/` — do not treat existing schema files as final.

---

## Env Variables

Validated at startup via `src/env.ts` — server throws on missing vars.

| Variable                | Purpose                                   |
| ----------------------- | ----------------------------------------- |
| `DATABASE_URL`          | PostgreSQL connection string              |
| `REDIS_URL`             | Redis connection URL (BullMQ + Socket.io) |
| `BETTER_AUTH_SECRET`    | better-auth signing secret                |
| `BETTER_AUTH_URL`       | Public URL of this backend                |
| `ORIGIN`                | Comma-separated allowed CORS origins      |
| `EMAIL_ADDRESS`         | Gmail address for Nodemailer              |
| `EMAIL_CLIENT_ID`       | Google OAuth client ID (Nodemailer)       |
| `EMAIL_CLIENT_SECRET`   | Google OAuth client secret (Nodemailer)   |
| `EMAIL_REFRESH_TOKEN`   | Google OAuth refresh token (Nodemailer)   |
| `OAUTH_CLIENT_ID`       | Google OAuth client ID (social login)     |
| `OAUTH_CLIENT_SECRET`   | Google OAuth client secret (social login) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name                     |
| `CLOUDINARY_API_KEY`    | Cloudinary API key                        |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret                     |

---

## Build Dependency Graph

Feature phases in build order. Items within a phase can be built in parallel; a phase cannot start until all its dependencies are complete.

```text
PHASE 0 — Infrastructure (no dependencies, all parallel)
┌─────────────────────┐  ┌──────────────────┐  ┌─────────────────────┐  ┌──────────────────────┐
│   DB Schema Design  │  │  Redis + BullMQ  │  │     Socket.io       │  │  Cloudinary + Multer │
│   (all tables)      │  │  setup           │  │     setup           │  │  setup               │
└──────────┬──────────┘  └────────┬─────────┘  └──────────┬──────────┘  └──────────┬───────────┘
           │                      │                       │                        │
           ▼                      │                       │                        │
PHASE 1 — Auth                    │                       │                        │
┌─────────────────────┐           │                       │                        │
│  better-auth setup  │           │                       │                        │
│  (org + rbac +      │           │                       │                        │
│   email verify +    │           │                       │                        │
│   social login)     │           │                       │                        │
└──────────┬──────────┘           │                       │                        │
           │                      │                       │                        │
           ▼                      ▼                       ▼                        │
PHASE 2 — Core Queues & Onboarding                                                 │
┌──────────────────┐  ┌───────────────────┐  ┌──────────────────────┐              │
│  Email Queue     │  │ Notification Queue│  │  Nodemailer +        │              │
│  (BullMQ worker) │  │ (BullMQ + Socket) │  │  React Email setup   │              │
└──────────────────┘  └───────────────────┘  └──────────┬───────────┘              │
                                                        │                          │
┌──────────────────────────────────────────────┐        │                          │
│  User Onboarding (auth required)             │◄───────┤                          │
│  personal info, education, preferences, GPA  │        │                          │
└─────────────────────┬────────────────────────┘        │                          │
                      │                                 │                          │
┌──────────────────────────────────────────────┐        │                          │
│  Agency Onboarding (auth + cloudinary)       │◄───────┤◄─────────────────────────┘
│  profile, docs upload, verification info     │        │
└─────────────────────┬────────────────────────┘        │
                      │                                 │
                      ▼                                 │
PHASE 3 — Agency Activation & Moderators                │
┌──────────────────────────────────────────────┐        │
│  Admin Approval Gate                         │        │
│  (agency blocked until admin approves)       │        │
└─────────────────────┬────────────────────────┘        │
                      │                                 │
┌──────────────────────────────────────────────┐        │
│  Agency Moderator Invite                     │◄───────┘
│  (agency-admin → email invite → org member)  │
└─────────────────────┬────────────────────────┘
                      │
                      ▼
PHASE 4 — Scholarships (agency approved required)
┌────────────────────────────┐   ┌───────────────────────────────────────────┐
│  Internal Scholarship CRUD │   │  External Scholarship Scraper             │
│  (post, publish, close)    │   │  (BullMQ cron + deduplicate + source_url) │
└───────────────┬────────────┘   └──────────────────────┬────────────────────┘
                │                                       │
                └───────────────────┬───────────────────┘
                                    ▼
PHASE 5 — Discovery & Matching (needs user profile + scholarships)
┌────────────────────────────────────────────────────────┐
│  Recommendation Engine                                 │
│  (% match: profile fields vs eligibility criteria)     │
└────────────────────────────────────────────────────────┘

PHASE 6 — Applications (needs scholarships + user onboarding)
┌────────────────────────────────────────────────────────┐
│  Multi-step Application Process                        │
│  define steps → apply → per-step doc requests →        │
│  approve/reject at each step                           │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
PHASE 7 — Alumni (needs applications complete)
┌────────────────────────────────────────────────────────┐
│  Alumni System                                         │
│  accepted → auto-mark alumni, presence tracking        │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
PHASE 8 — Chat (needs alumni + Socket.io)
┌────────────────────────────────────────────────────────┐
│  Alumni ↔ Student Chat                                 │
│  real-time messages + file sharing + online status     │
└────────────────────────────────────────────────────────┘
```

**Key blockers:**

| Blocked by              | Unlocks                                         |
| ----------------------- | ----------------------------------------------- |
| DB Schema               | Everything                                      |
| better-auth setup       | Both onboarding flows, moderator invite         |
| Agency Onboarding       | Admin approval gate                             |
| Admin Approval          | Scholarship posting                             |
| User Onboarding         | Applications, Recommendation engine             |
| Scholarships exist      | Applications, Recommendations                   |
| Applications accepted   | Alumni system                                   |
| Alumni system           | Chat                                            |
| Socket.io setup         | Chat, in-app notifications                      |
| BullMQ + Redis setup    | Scraper, email queue, notification queue        |

---

## API Documentation

Implementation-time API docs live in:

- `docs/api/` — one `.md` file per route module, named after the mount prefix
- `docs/sockets/` — one `.md` file per Socket.io namespace

Feature design docs (API + web contracts, flows, types) live in [`docs/features/`](../../docs/features/) at the monorepo root.

Write implementation docs **after each phase completes**. Docs must reflect what was
actually built, not the design plan. Update `docs/api/README.md` when adding a new file.

**File naming:** mount prefix → file name.

| Mount prefix | Doc file |
| --- | --- |
| `/api/onboarding` | `docs/api/onboarding.md` |
| `/api/agency-onboarding` | `docs/api/agency-onboarding.md` |
| `/api/team` | `docs/api/team.md` |
| Socket.io `/notifications` | `docs/sockets/notifications.md` |

**Endpoint format** — each endpoint uses this structure:

```text
## `METHOD /api/prefix/path`

One-line description.

**Auth:** `requireAuth` | Public
**Permission:** `resource: ['action']`  ← only if applicable

### Path Parameters / Query Parameters / Request Body

(table or JSON code block)

### Response `2xx`

(JSON code block)

### Errors

| Status | Reason |
| ------ | ------ |
| `400`  | ... |
```

**Socket format** — each namespace file documents: connection URL + auth requirement,
then each Server→Client and Client→Server event with payload shape.

**Linting:** `.markdownlint.json` at the project root disables MD013 (line length),
MD060 (table alignment), and sets MD024 siblings-only. Do not change these rules.

---

## Versioning

See root [`CLAUDE.md`](../../CLAUDE.md) for versioning rules. API phase completions bump `MINOR` (e.g. `0.1.0` after Phase 1).

---

## Code Conventions

- Path alias `@/*` maps to `src/*`.
- Controllers stay thin — no business logic, no direct DB calls.
- Services own all DB queries and business rules.
- Zod schemas in `<feature>.schema.ts` — validate request bodies via `validate` middleware before the controller. Never duplicate validation in the controller.
- DB schema files in `src/db/schema/` — one file per domain.
- Helper functions in `src/helper/` — pure, reusable, no side effects.
- Shared types in `src/types/` — no runtime code, types only.
- Run `pnpm check` (Biome) before committing.
