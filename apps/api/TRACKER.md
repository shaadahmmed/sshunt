# Scholarship Hunt — Backend Tracker

> **Source of truth for build progress, known issues, and decisions.**
> Updated by Claude automatically as work completes. Phases follow the build dependency graph in `CLAUDE.md`.

---

## Version History

| Version | Phase | Date | Summary |
| ------- | ----- | ---- | ------- |
| `0.0.1` | 0 | 2026-06-01 | Infrastructure: skeleton, env, schema, Redis, queues |
| `0.1.0` | 1 | 2026-06-01 | Auth: org plugin, email queues, org schema + migrations, org-based RBAC |
| `0.2.0` | 2 | 2026-06-02 | Workers, Socket.io, email templates, student + agency onboarding |
| `0.3.0` | 3 | 2026-06-05 | Agency activation: admin approve/reject, status gate, moderator invite, approval notifications |
| `0.4.0` | 4+5 | 2026-06-05 | Scholarships CRUD + steps + recommendations engine |
| `0.8.0` | 6+7+8 | 2026-06-06 | Applications (both sides), alumni directory, chat (REST + Socket.io) |
| `0.9.0` | 9 | 2026-06-06 | Scraper: worker, registry, scholarshipbd example, GH Actions cron |

---

## Phase Progress

### Phase 0 — Infrastructure ✅ Complete

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Express app skeleton | `src/app.ts`, `src/server.ts` | ✅ Done |
| Global error middleware | `src/middleware/error.middleware.ts` | ✅ Done |
| Standard response helpers `{ data, message }` / `{ error }` | `src/helper/response.ts` | ✅ Done |
| Env validation (`@t3-oss/env-core`, 14 vars, fail-fast) | `src/env.ts` | ✅ Done |
| Drizzle + PostgreSQL connection | `src/db/index.ts` | ✅ Done |
| DB schema — auth tables (user, session, account, verification) | `src/db/schema/auth.ts` | ✅ Done |
| DB schema — user_profiles | `src/db/schema/user.ts` | ✅ Done |
| DB schema — agencies, agency_documents | `src/db/schema/agency.ts` | ✅ Done |
| DB schema — scraper_sources, scholarships, scholarship_steps | `src/db/schema/scholarship.ts` | ✅ Done |
| DB schema — applications, application_step_progress, application_documents | `src/db/schema/application.ts` | ✅ Done |
| DB schema — conversations, messages | `src/db/schema/chat.ts` | ✅ Done |
| DB schema — notifications | `src/db/schema/notification.ts` | ✅ Done |
| Schema barrel export | `src/db/schema/index.ts` | ✅ Done |
| First clean migration (16 tables) | `drizzle/0000_peaceful_wendigo.sql` | ✅ Done |
| Redis client (ioredis, `maxRetriesPerRequest: null`) | `src/lib/redis.ts` | ✅ Done |
| Email queue (BullMQ, 3 retries, exponential backoff) | `src/lib/queues/email.queue.ts` | ✅ Done |
| Notification queue | `src/lib/queues/notification.queue.ts` | ✅ Done |
| Scraper queue | `src/lib/queues/scraper.queue.ts` | ✅ Done |
| Docker — Postgres + Redis services | `compose.yml`, `compose.run.yml` | ✅ Done |
| Auth middleware (`requireAuth`) | `src/middleware/auth.middleware.ts` | ✅ Done |
| RBAC middleware (`requirePermission`) | `src/middleware/role.middleware.ts` | ✅ Done |
| Zod validate middleware | `src/middleware/validate.middleware.ts` | ✅ Done |
| Multer + Cloudinary upload lib | `src/lib/multer.ts`, `src/lib/cloudinary.ts` | ✅ Done |
| Email transport (Nodemailer) | `src/lib/email.ts` | ✅ Done |
| RBAC definition (`createAccessControl`) | `src/lib/rbac.ts` | ✅ Done |
| better-auth base config (email/password, email verify, social, hooks) | `src/lib/auth.ts`, `src/lib/auth-options/` | ✅ Done |
| `user_profiles` auto-created on user signup (databaseHook) | `src/lib/auth-options/hooks.ts` | ✅ Done |

---

### Phase 1 — Auth ✅ Complete

> **Depends on:** Phase 0

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Add Organization plugin to better-auth config | `src/lib/auth.ts`, `src/lib/auth-options/plugins.ts` | ✅ Done |
| Wire `sendInvitationEmail` → `emailQueue` in org plugin | `src/lib/auth-options/plugins.ts` | ✅ Done |
| Wire `sendVerificationEmail` + `sendResetPassword` → `emailQueue` | `src/lib/auth-options/authentication.ts` | ✅ Done |
| Regenerate auth schema to include org/member/invitation tables | `src/db/schema/auth.ts` → run `pnpm auth:generate` | ✅ Done |
| Generate + apply migration for new auth tables | `drizzle/0001_conscious_stick.sql` | ✅ Done |
| Add FK `agencies.org_id → organization.id` + new migration | `src/db/schema/agency.ts`, `drizzle/0002_heavy_hellfire_club.sql` | ✅ Done |
| Update `requirePermission` to resolve org-based roles | `src/middleware/role.middleware.ts` | ✅ Done |

**Version bump on completion:** `0.0.1` → `0.1.0`

---

### Phase 2 — Core Queues & Onboarding ✅ Complete

> **Depends on:** Phase 1

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Email worker (BullMQ worker + Nodemailer send) | `src/jobs/email.worker.ts` | ✅ Done |
| Notification worker (BullMQ + DB insert + Socket.io push) | `src/jobs/notification.worker.ts` | ✅ Done |
| Socket.io setup (`/chat`, `/notifications` namespaces, Redis adapter, session auth on connect) | `src/sockets/`, `src/server.ts` | ✅ Done |
| React Email templates (verify, reset, org-invite, application status) | `emails/` | ✅ Done |
| Student onboarding (personal info, education, tests, social links) | `src/app/onboarding/` — rewritten | ✅ Done |
| Agency onboarding (org creation, profile, verification submission) | `src/app/agency-onboarding/` — rewritten | ✅ Done |
| New DB tables: `user_education`, `user_tests`, `user_social_links` | `src/db/schema/`, migration `0003` | ✅ Done |
| `user` table: `onboarding` + `currentStep` columns | `src/db/schema/auth.ts`, migration `0003` | ✅ Done |
| `agencies` table: phone, address, registration, contact, type, year, bio, license | `src/db/schema/agency.ts`, migration `0003` | ✅ Done |

**Version bump on completion:** `0.1.0` → `0.2.0`

---

### Phase 3 — Agency Activation & Moderators ✅ Complete

> **Depends on:** Phase 2

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Admin — list pending agencies, approve/reject with reason | `src/app/agency/` — full rewrite | ✅ Done |
| Agency status gate — block scholarship posting if not `approved` | `src/middleware/agency.middleware.ts` | ✅ Done |
| Moderator invite (agency-admin → direct DB insert + emailQueue) | `src/app/team/` — new module | ✅ Done |
| Notification — agency approved/rejected email + in-app | `src/app/agency/agency.service.ts`, `emails/agency-status.email.tsx` | ✅ Done |

**Version bump on completion:** `0.2.0` → `0.3.0`

---

### Phase 4 — Scholarships ✅ Complete

> **Depends on:** Phase 3

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Internal scholarship CRUD (create, update, publish, close, delete) | `src/app/scholarship/` — rewritten | ✅ Done |
| Scholarship step management (add/edit/remove steps) | `src/app/scholarship/scholarship.service.ts` | ✅ Done |

**Version bump on completion:** `0.3.0` → `0.4.0` (bundled with Phase 5)

---

### Phase 5 — Discovery & Recommendations ✅ Complete

> **Depends on:** Phase 2, Phase 4

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Browse/search/filter scholarships (public, published, not deleted) | `src/app/scholarship/` | ✅ Done |
| Recommendation engine — % match: user profile vs eligibility fields | `src/app/recommendations/` | ✅ Done |
| Match scoring: GPA, age, degree level, field of study, nationality, gender | `src/app/recommendations/recommendations.service.ts` | ✅ Done |

**Version bump on completion:** bundled into `0.4.0`

---

### Phase 6 — Applications ✅ Complete

> **Depends on:** Phase 4, Phase 2

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Student applies to scholarship (create application + step progress rows) | `src/app/applications/` — rewritten | ✅ Done |
| Agency reviews application step-by-step (start_review, approve, request_document, reject) | `src/app/agency/agency-applications.service.ts` | ✅ Done |
| Document request per step (`awaiting_document` status + reviewerNote) | `agency-applications.service.ts` | ✅ Done |
| Student uploads document for a step | `POST /api/applications/:id/steps/:stepId/document` | ✅ Done |
| Final accept (all steps approved → `accepted`); bulk reject | `agency-applications.service.ts` | ✅ Done |
| Notifications on all status changes (BullMQ inline in service layer) | `notificationQueue` + `emailQueue` | ✅ Done |

**Version bump on completion:** bundled into `0.8.0`

---

### Phase 7 — Alumni ✅ Complete

> **Depends on:** Phase 6

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Auto-mark user as alumni when last application step is approved | `reviewApplicationStep` in `agency-applications.service.ts` | ✅ Done |
| Alumni directory (browse, filter by field/degree/online) | `src/app/alumni/` | ✅ Done |
| Online presence tracking via Redis in `/chat` namespace | `src/sockets/chat.ts` (connect/disconnect) | ✅ Done |

**Version bump on completion:** bundled into `0.8.0`

---

### Phase 8 — Chat ✅ Complete

> **Depends on:** Phase 7, Phase 2

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Start conversation (student → alumni, one thread per pair, idempotent) | `POST /api/chat/conversations` | ✅ Done |
| List conversations with otherParty + lastMessage + isOnline | `GET /api/chat/conversations` | ✅ Done |
| Cursor-based message history (newest-first, `before` param) | `GET /api/chat/conversations/:id/messages` | ✅ Done |
| File upload to Cloudinary `scholarship-hunt/chat/` | `POST /api/chat/conversations/:id/files` | ✅ Done |
| Socket.io `chat:join` / `chat:leave` (room per conversation, party check) | `src/sockets/chat.ts` | ✅ Done |
| Socket.io `chat:message` (insert DB row, broadcast full message object) | `src/sockets/chat.ts` | ✅ Done |
| Socket.io `chat:typing` / `chat:stop_typing` relay | `src/sockets/chat.ts` | ✅ Done |
| Message soft delete (retract) | — | ⏳ Deferred — no REST or socket endpoint defined in docs |

**Version bump on completion:** `0.4.0` → `0.8.0`

---

### Phase 9 — Scraper ✅ Complete

> **Depends on:** Phase 4

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Scraper worker (BullMQ worker, per-source scraper registry) | `src/jobs/scraper.worker.ts` | ✅ Done |
| Per-source scraper functions | `src/scrapers/` | ✅ Done |
| External scholarship upsert with deduplication | `scraper.worker.ts` — `onConflictDoUpdate` on `(scraperSourceId, externalId)` | ✅ Done |
| Trigger endpoint (secret-gated) | `src/app/scraper/scraper.route.ts` — `POST /api/scraper/run` | ✅ Done |
| GitHub Actions cron workflow | `.github/workflows/scraper.yml` — daily at 00:00 UTC, `workflow_dispatch` | ✅ Done |

**Note:** Cron scheduling is handled by GitHub Actions (not a separate scheduler process). The workflow POSTs to `/api/scraper/run` with `SCRAPER_SECRET`; the server enqueues BullMQ jobs for all active sources. To add a new source: insert a row into `scraper_sources` and add a matching entry in `src/scrapers/registry.ts`.

**Version bump on completion:** `0.8.0` → `0.9.0`

---

## Known Issues & Bugs

| # | Severity | Description | File(s) | Status |
| - | -------- | ----------- | ------- | ------ |
| 1 | Low | `multer-storage-cloudinary@4.0.0` expects `cloudinary@^1.x`; project has `2.10.0`. Warning is cosmetic — v2 maintains `uploader.upload_stream` API. No runtime breakage. | `package.json` | Open (accepted) |
| 2 | Medium | `src/app/team/team.route.ts` uses `as RequestHandler` (single cast) on typed handlers — TS2352. Should be `as unknown as RequestHandler`. Pre-existing; fix is safe but touches a working module. | `src/app/team/team.route.ts` | ✅ Fixed |
| 3 | Low | `src/test.ts` exists at root of `src/` — dev scratch file, not part of any route. | `src/test.ts` | ✅ Fixed |
| 4 | Low | `src/app/user/user.schema.ts` and `user.service.ts` reference deleted schema files (`@/db/schema/social-link`, `@/db/schema/user-profile`) and a renamed export (`userTest`). Placeholder stubs from pre-Phase-0. | `src/app/user/` | ✅ Fixed |
| 5 | Medium | `agencies.org_id` FK to `organization.id` — fixed in Phase 1, migration 0002. | `src/db/schema/agency.ts` | ✅ Fixed |

---

## Deferred Decisions

| Topic | Decision | Phase to Resolve |
| ----- | -------- | ---------------- |
| `user.role` vs org membership for `requirePermission` | Resolved in Phase 1: middleware queries `member` table when `user.role = 'user'` and elevates to org role if found. | ✅ Resolved |
| Recommendation scoring algorithm | Simple % match on nullable eligibility fields. Null fields = no penalty (scholarship open to all). | ✅ Resolved (Phase 5) |
| Scraper per-source implementations | `scraper_key` in DB maps to a function registry in code. First source TBD. | Phase 9 |
| Admin UI / admin routes | `admin` role is defined in RBAC but no admin routes exist. Scope TBD. | Post-MVP |
| Message read receipts | Not in current schema — can add `read_at` to messages if needed. | Post-MVP |
| Message soft delete (retract) | Schema has `deleted_at` on messages. No REST/socket endpoint defined in docs. Implement if frontend needs it. | Post-MVP |
