# API Reference — Scholarship Hunt

> **This is the API surface contract.** For business logic, flows, and implementation notes see the feature docs in `docs/`.

---

## Base URL

| Environment | Base URL                |
| ----------- | ----------------------- |
| Local dev   | `http://localhost:3000` |
| Production  | Set via `BETTER_AUTH_URL` env var |

All custom routes are prefixed with `/api`. better-auth routes live at `/api/auth/*` and are managed by the library.

---

## Authentication

Sessions are managed by **better-auth** via an **httpOnly cookie** set on sign-in. All protected routes read this cookie — no `Authorization` header needed.

| Status | Meaning |
| ------ | ------- |
| `401`  | No valid session (not signed in) |
| `403`  | Session valid but insufficient permission, email not verified, or onboarding not complete |

---

## Standard Response Shapes

### Success

```json
{ "data": { }, "message": "Human-readable result" }
```

For paginated lists:

```json
{
  "data": [],
  "meta": { "total": 100, "page": 1, "limit": 20 },
  "message": "..."
}
```

### Error

```json
{ "error": { "status": 404, "message": "Scholarship not found" } }
```

Validation errors add a `details` array of Zod issues:

```json
{ "error": { "status": 400, "message": "Validation failed", "details": [...] } }
```

---

## Common Middleware

| Middleware | What it does |
| ---------- | ------------ |
| `requireAuth` | Validates session cookie; attaches `req.user` and `req.session`; rejects unverified emails with `403` |
| `requirePermission(perm)` | Checks RBAC; must come after `requireAuth` |
| `requireOnboarding` | Checks `user_profiles.onboarding_completed`; used on student-only routes |
| `requireApprovedAgency` | Checks `agencies.status = 'approved'`; attaches `req.agency` |
| `validate(schema)` | Runs Zod schema against request body; returns `400` with details on failure |

---

## Modules

| File | Routes | Phase |
| ---- | ------ | ----- |
| [auth.md](./auth.md) | `/api/auth/*` — sign up, sign in, verify, reset, OAuth, accept invitation | 1 |
| [onboarding.md](./onboarding.md) | `/api/onboarding/*` — student multi-step profile setup | 2 |
| [agency-onboarding.md](./agency-onboarding.md) | `/api/agency-onboarding/*` — agency multi-step setup | 2 |
| [agency.md](./agency.md) | `/api/agency/*` — admin approval: list pending, get, approve, reject | 3 |
| [team.md](./team.md) | `/api/team/*` — invite moderators, manage members | 3 |
| [scholarships.md](./scholarships.md) | `/api/scholarships/*` — student browse + apply · `/api/agency/scholarships/*` — agency CRUD + review | 4 |
| [applications.md](./applications.md) | `/api/applications/*` — student application list and withdraw | 4 |
| [recommendations.md](./recommendations.md) | `/api/recommendations/*` — match score, ranked list | 5 |
| [alumni.md](./alumni.md) | `/api/alumni/*` — directory and profiles | 7 ⏳ |
| [chat.md](./chat.md) | `/api/chat/*` — conversation and message REST endpoints | 8 ⏳ |
| [notifications.md](./notifications.md) | `/api/notifications/*` — notification history and mark-read | future ⏳ |

## Socket.io

| File | Namespace | Phase |
| ---- | --------- | ----- |
| [../sockets/notifications.md](../sockets/notifications.md) | `/notifications` — real-time push | 2 |
| [../sockets/chat.md](../sockets/chat.md) | `/chat` — real-time messaging | 8 ⏳ |
