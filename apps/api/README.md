# Scholarship Hunt — Backend

A scholarship discovery and application platform. Agencies post scholarships; students discover, match, and apply. External scholarships are scraped automatically. Alumni consult students via real-time chat.

> Current version: `0.0.1` · Phase 0 complete — see [TRACKER.md](./TRACKER.md) for build progress

---

## Prerequisites

- [Node.js](https://nodejs.org/) v20+
- [pnpm](https://pnpm.io/) v10+
- [Docker](https://www.docker.com/) (for local Postgres + Redis)

---

## Quick Start

```bash
pnpm install
cp .env.example .env   # fill in your env vars

pnpm docker:up         # start Postgres + Redis
pnpm db:migrate        # apply DB migrations
pnpm dev               # http://localhost:3000
```

Or all at once:

```bash
pnpm dev:setup
```

---

## Scripts

| Command | Description |
| ------- | ----------- |
| `pnpm dev` | Start dev server with hot reload |
| `pnpm build` | Compile TypeScript to `dist/` |
| `pnpm start` | Run compiled output |
| `pnpm dev:setup` | Full setup: install → docker → migrate → dev |
| `pnpm db:generate` | Generate Drizzle migration from schema changes |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:studio` | Open Drizzle Studio (DB GUI) |
| `pnpm docker:up` | Start local Postgres + Redis |
| `pnpm email` | Preview React Email templates at `localhost:3001` |

---

## Stack

| Concern | Technology |
| ------- | ---------- |
| Runtime | Node.js ESM |
| Language | TypeScript 6 |
| Framework | Express v5 |
| ORM | Drizzle ORM |
| Database | PostgreSQL |
| Cache / Queue broker | Redis (ioredis) |
| Job queue | BullMQ |
| Auth | better-auth (Organization + RBAC) |
| Real-time | Socket.io |
| Validation | Zod v4 |
| File upload | Multer → Cloudinary |
| Email | Nodemailer + React Email |

---

## Environment Variables

Copy `.env.example` and fill in the values. The server throws on startup if any required variable is missing.

| Variable | Description |
| -------- | ----------- |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis URL (BullMQ + Socket.io adapter) |
| `BETTER_AUTH_SECRET` | Session signing secret |
| `BETTER_AUTH_URL` | Public URL of this backend |
| `ORIGIN` | Comma-separated allowed CORS origins |
| `EMAIL_ADDRESS` | Gmail address for sending email |
| `EMAIL_CLIENT_ID` | Google OAuth client ID (Nodemailer) |
| `EMAIL_CLIENT_SECRET` | Google OAuth client secret (Nodemailer) |
| `EMAIL_REFRESH_TOKEN` | Google OAuth refresh token (Nodemailer) |
| `OAUTH_CLIENT_ID` | Google OAuth client ID (social login) |
| `OAUTH_CLIENT_SECRET` | Google OAuth client secret (social login) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

---

## API

Full API reference lives in [`docs/api/`](./docs/api/):

| Module | File |
| ------ | ---- |
| Auth | [`docs/api/auth.md`](./docs/api/auth.md) |
| Onboarding | [`docs/api/onboarding.md`](./docs/api/onboarding.md) |
| Agency | [`docs/api/agency.md`](./docs/api/agency.md) |
| Scholarships | [`docs/api/scholarships.md`](./docs/api/scholarships.md) |
| Applications | [`docs/api/applications.md`](./docs/api/applications.md) |
| Recommendations | [`docs/api/recommendations.md`](./docs/api/recommendations.md) |
| Alumni | [`docs/api/alumni.md`](./docs/api/alumni.md) |
| Chat | [`docs/api/chat.md`](./docs/api/chat.md) |
| Notifications | [`docs/api/notifications.md`](./docs/api/notifications.md) |

---

## Project Structure

```text
src/
├── app/          Feature modules (route · controller · service · schema)
├── db/           Drizzle client + schema files
├── jobs/         BullMQ queue definitions and workers
├── sockets/      Socket.io namespaces and event handlers
├── lib/          Shared clients (auth, redis, cloudinary, email, multer)
├── middleware/   Auth, permission, validation, error handling
├── helper/       Pure utility functions
├── types/        Shared TypeScript types
├── app.ts        Express app + Socket.io setup
├── server.ts     HTTP server entry point
└── env.ts        Validated env vars
```

---

## Docs

- [`CLAUDE.md`](./CLAUDE.md) — architecture decisions, code conventions, build phase graph
- [`TRACKER.md`](./TRACKER.md) — completed tasks, known bugs, deferred decisions
- [`docs/`](./docs/) — feature specifications and API reference
