# User (Student) Onboarding

## Overview

After a student signs up and verifies their email, they are redirected to the onboarding flow. Onboarding is **mandatory** — the student cannot access home, browse scholarships, or apply until `onboarding_completed = true` on their `user_profiles` row.

This gate is enforced on the frontend by checking onboarding status after login. The backend exposes a status endpoint for this check.

The profile data collected here is the input for the **recommendation engine** — every eligibility field maps directly to a scholarship criteria field. Incomplete profiles mean poor or no recommendations, so completion is required.

---

## Flow

```text
1. User signs up → email verification sent
2. User verifies email → session created, email_verified = true
3. Frontend checks GET /api/onboarding/status
   → { completed: false } → redirect to /onboarding page
4. User fills in the onboarding form and submits
   POST /api/onboarding/complete
5. Backend creates user_profiles row, sets onboarding_completed = true
6. Frontend redirects to home
```

On subsequent logins:

```text
1. User logs in
2. Frontend checks GET /api/onboarding/status
   → { completed: true } → go to home
   → { completed: false } → back to /onboarding (e.g. they dropped off)
```

---

## API Routes

All routes require `requireAuth`. No permission check beyond a valid session — a user can only access their own onboarding.

---

### `GET /api/onboarding/status`

Check whether the current user has completed onboarding.

**Auth:** `requireAuth`

**Response `200`:**

```json
{
  "data": {
    "completed": false,
    "profile": null
  },
  "message": "Onboarding status fetched"
}
```

If already completed:

```json
{
  "data": {
    "completed": true,
    "profile": {
      "avatarUrl": "https://...",
      "dateOfBirth": "2000-04-15",
      "gender": "male",
      "nationality": "Bangladeshi",
      "gpa": 3.75,
      "degreeLevel": "bachelor",
      "fieldOfStudy": "Computer Science",
      "bio": "..."
    }
  },
  "message": "Onboarding status fetched"
}
```

---

### `POST /api/onboarding/complete`

Submit the onboarding form. Creates the `user_profiles` row and sets `onboarding_completed = true`.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data` (avatar is an optional file upload)

**Request fields:**

| Field           | Type    | Required | Notes                                                    |
| --------------- | ------- | -------- | -------------------------------------------------------- |
| `dateOfBirth`   | string  | yes      | ISO date `YYYY-MM-DD`                                    |
| `gender`        | string  | yes      | `male`, `female`, `other`, `prefer_not_to_say`           |
| `nationality`   | string  | yes      | Country name or ISO code                                 |
| `gpa`           | number  | yes      | 0.00 – 4.00 (or local scale — store as decimal(3,2))     |
| `degreeLevel`   | string  | yes      | `diploma`, `bachelor`, `master`, `phd`, `other`          |
| `fieldOfStudy`  | string  | yes      | Free text, e.g. "Computer Science"                       |
| `bio`           | string  | no       | Short personal bio                                       |
| `avatar`        | file    | no       | Image file — uploaded to `scholarship-hunt/users/`       |

> Avatar uploads go to `scholarship-hunt/users/` on Cloudinary. Add this folder to the Cloudinary config in `src/lib/cloudinary.ts` and update the Cloudinary folders table in [architecture.md](./architecture.md).

**Business rules:**

- If a `user_profiles` row already exists for this user → return `409 Conflict`. Use `PUT /api/onboarding/profile` to update.
- `gpa` must be between 0 and 4.00 (validate in Zod schema).
- `dateOfBirth` must be in the past (validate in Zod schema).
- Avatar is optional — if not uploaded, `avatar_url` stays null.

**Response `201`:**

```json
{
  "data": {
    "id": "clz1abc...",
    "userId": "clz2def...",
    "avatarUrl": null,
    "dateOfBirth": "2000-04-15",
    "gender": "male",
    "nationality": "Bangladeshi",
    "gpa": "3.75",
    "degreeLevel": "bachelor",
    "fieldOfStudy": "Computer Science",
    "bio": null,
    "isAlumni": false,
    "onboardingCompleted": true
  },
  "message": "Onboarding completed successfully"
}
```

**Errors:**

| Status | Condition                                    |
| ------ | -------------------------------------------- |
| `400`  | Validation failure (Zod)                     |
| `401`  | Not authenticated                            |
| `409`  | Profile already exists for this user         |

---

### `PUT /api/onboarding/profile`

Update profile fields after onboarding is complete. All fields are optional — only provided fields are updated.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data`

**Request fields:** same as `POST /api/onboarding/complete` but all optional.

**Business rules:**

- Requires `onboarding_completed = true`. If profile does not exist → `404`.
- Avatar: if a new file is uploaded, replace the existing Cloudinary asset (delete old, upload new).
- `isAlumni` is **not** updatable via this endpoint — it is set automatically by the application system.

**Response `200`:**

```json
{
  "data": { ...updated profile fields },
  "message": "Profile updated successfully"
}
```

**Errors:**

| Status | Condition                       |
| ------ | ------------------------------- |
| `400`  | Validation failure              |
| `401`  | Not authenticated               |
| `404`  | Profile not found               |

---

## Profile Fields & Recommendation Mapping

Each profile field maps directly to a scholarship eligibility field in the `scholarships` table. This is how the recommendation engine calculates the match score.

| `user_profiles` field | Matches `scholarships` field | Match logic                                    |
| --------------------- | ---------------------------- | ---------------------------------------------- |
| `gpa`                 | `min_gpa`, `max_gpa`         | Profile GPA falls within scholarship range     |
| `degree_level`        | `degree_level`               | Exact match                                    |
| `field_of_study`      | `field_of_study`             | Case-insensitive match or `null` (open to all) |
| `nationality`         | `nationality`                | Match or scholarship has `any`                 |
| `gender`              | `gender`                     | Match or scholarship has `any`                 |
| `date_of_birth`       | `min_age`, `max_age`         | Age calculated at query time from DOB          |
| —                     | `financial_need`             | Not in profile V1 — treated as always matched  |

> See [recommendations.md](./recommendations.md) for the full scoring algorithm.

---

## Onboarding Gate Middleware

A `requireOnboarding` middleware can be added to routes that require a complete profile (e.g. applying to scholarships, viewing personalized recommendations). It checks the `onboarding_completed` flag after `requireAuth`.

```ts
// src/middleware/onboarding.middleware.ts (to be created)
export async function requireOnboarding(req, res, next) {
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, req.user.id),
  })
  if (!profile?.onboardingCompleted) {
    return next(createHttpError.Forbidden('Complete onboarding before accessing this resource'))
  }
  next()
}
```

Usage:

```ts
router.post('/apply', requireAuth, requireOnboarding, requirePermission(...), controller)
```

---

## Module Location

```text
src/app/onboarding/
├── onboarding.route.ts
├── onboarding.controller.ts
├── onboarding.service.ts
└── onboarding.schema.ts
```

Registered at `/api/onboarding` in `src/app.ts`.
