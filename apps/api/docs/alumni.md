# Alumni

## Overview

Alumni are students whose scholarship application was **accepted at all steps**. They are automatically marked when the final application step is approved — there is no manual process.

Alumni act as **peer consultants**. Any authenticated, onboarded student can browse the alumni list and initiate a real-time chat conversation with them. See [chat.md](./chat.md) for the messaging system.

---

## How a Student Becomes Alumni

There is no separate alumni table. Alumni status is a flag on the existing profile:

```text
user_profiles.is_alumni = true
```

This is set in one place only — the application service when the last step is approved. See [applications.md](./applications.md#alumni-auto-marking-trigger) for the exact code.

`is_alumni` is **never** set manually via any API endpoint.

---

## Alumni Profile

An alumni's public profile is built from fields already in `user_profiles` plus their accepted scholarship from the `applications` table.

| Field              | Source                                      |
| ------------------ | ------------------------------------------- |
| `name`             | `user.name` (better-auth)                   |
| `avatarUrl`        | `user_profiles.avatar_url`                  |
| `bio`              | `user_profiles.bio`                         |
| `degreeLevel`      | `user_profiles.degree_level`                |
| `fieldOfStudy`     | `user_profiles.field_of_study`              |
| `nationality`      | `user_profiles.nationality`                 |
| `acceptedScholarship` | Title of the scholarship they were accepted for |
| `isOnline`         | Live presence from Redis (Socket.io `/chat` namespace) |

---

## Presence Tracking

Online status is tracked via the Socket.io `/chat` namespace — no dedicated DB column.

```text
Alumni connects to /chat namespace
  → Redis SET alumni:presence:{userId} = "1" (with TTL or persistent)

Alumni disconnects
  → Redis DEL alumni:presence:{userId}
```

When `GET /api/alumni` responds, it checks Redis for each alumni's presence key and attaches `isOnline: true/false` to each result.

This is a best-effort signal — if the Redis key is missing it means offline (or the connection was lost ungracefully). No stale `isOnline = true` state persists longer than the Socket.io server heartbeat interval.

---

## API Routes

### `GET /api/alumni`

List all alumni. Available to any authenticated, onboarded student.

**Auth:** `requireAuth` + `requireOnboarding`

**Query params:**

| Param          | Type   | Notes                                               |
| -------------- | ------ | --------------------------------------------------- |
| `fieldOfStudy` | string | Case-insensitive partial match                      |
| `degreeLevel`  | string | Exact match                                         |
| `onlineOnly`   | bool   | `true` — return only currently online alumni        |
| `page`         | int    | Default `1`                                         |
| `limit`        | int    | Default `20`, max `50`                              |

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "name": "Jane Doe",
      "avatarUrl": "https://...",
      "bio": "CS grad, now working at a research lab.",
      "degreeLevel": "master",
      "fieldOfStudy": "Computer Science",
      "nationality": "Bangladeshi",
      "acceptedScholarship": "Global STEM Scholarship 2025",
      "isOnline": true
    }
  ],
  "meta": { "total": 12, "page": 1, "limit": 20 },
  "message": "Alumni fetched"
}
```

---

### `GET /api/alumni/:id`

Get a single alumni's public profile.

**Auth:** `requireAuth`

**Business rules:**

- `id` is the `user.id` (not `user_profiles.id`).
- Returns `404` if the user exists but `is_alumni = false`.

**Response `200`:**

```json
{
  "data": {
    "id": "clz...",
    "name": "Jane Doe",
    "avatarUrl": "https://...",
    "bio": "CS grad, now working at a research lab.",
    "degreeLevel": "master",
    "fieldOfStudy": "Computer Science",
    "nationality": "Bangladeshi",
    "acceptedScholarship": "Global STEM Scholarship 2025",
    "isOnline": true
  },
  "message": "Alumni fetched"
}
```

**Errors:**

| Status | Condition                              |
| ------ | -------------------------------------- |
| `401`  | Not authenticated                      |
| `404`  | User not found or not an alumni        |

---

### `GET /api/alumni/me`

An alumni views their own alumni profile and sees how they appear to students.

**Auth:** `requireAuth`

**Business rules:**

- Returns `403` if `user_profiles.is_alumni = false` for the current user.

**Response `200`:** same shape as `GET /api/alumni/:id`.

**Errors:**

| Status | Condition                       |
| ------ | ------------------------------- |
| `401`  | Not authenticated               |
| `403`  | Current user is not an alumni   |

---

## Module Location

```text
src/app/alumni/
├── alumni.route.ts
├── alumni.controller.ts
├── alumni.service.ts
└── alumni.schema.ts
```

Registered at `/api/alumni` in `src/app.ts`.

Presence reads (`Redis GET alumni:presence:{userId}`) are called inside `alumni.service.ts` — no direct Redis calls in the controller.
