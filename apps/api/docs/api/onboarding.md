# Student Onboarding API

Base path: `/api/onboarding`

Multi-step setup for students before they can apply to scholarships. Steps advance in order and are idempotent — safe to resubmit. Progress is tracked on `user.currentStep` (0–4).

**Auth (all routes):** `requireAuth` + `requirePermission({ scholarshipApplication: ['create'] })` — students only

> Full flow documentation: [`docs/onboarding.md`](../onboarding.md)

---

## `GET /api/onboarding/status`

Return the current onboarding state for the authenticated user.

### Response `200`

```json
{
  "data": { "onboarding": true, "currentStep": 2 },
  "message": "Onboarding status fetched"
}
```

`onboarding: false` means onboarding is complete. `currentStep` is the last completed step (0–4).

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |
| `403`  | Not a student     |

---

## `POST /api/onboarding/profile`

Save step 1 — personal profile. Upserts `user_profiles`. All fields optional.

### Request Body

```json
{
  "bio": "Interested in CS scholarships.",
  "dateOfBirth": "2000-01-15",
  "gender": "male",
  "nationality": "Bangladeshi"
}
```

`gender`: `"male"` | `"female"` | `"other"` | `"prefer_not_to_say"`

### Response `200`

```json
{ "data": { "currentStep": 1 }, "message": "Profile saved" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `400`  | Validation failed |
| `401`  | Not authenticated |
| `403`  | Not a student     |

---

## `POST /api/onboarding/education`

Save step 2 — education history. Replaces all existing entries for this user.

### Request Body

```json
{
  "entries": [
    {
      "currentLevel": "undergraduate",
      "institution": "BRAC University",
      "subject": "Computer Science",
      "gpa": "3.75",
      "passingYear": 2025,
      "isCurrentlyStudying": true
    }
  ]
}
```

`currentLevel`: `"ssc"` | `"hsc"` | `"o-level"` | `"a-level"` | `"undergraduate"` | `"postgraduate"` | `"phd"` — `entries` must have at least one item.

### Response `200`

```json
{ "data": { "currentStep": 2 }, "message": "Education saved" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `400`  | Validation failed |
| `401`  | Not authenticated |

---

## `POST /api/onboarding/test`

Save step 3 — standardised test scores. Replaces all existing entries. Send `entries: []` to clear.

### Request Body

```json
{
  "entries": [
    { "testName": "IELTS", "score": "7.5", "maxScore": "9.0" },
    { "testName": "GRE",   "score": "320", "maxScore": "340" }
  ]
}
```

### Response `200`

```json
{ "data": { "currentStep": 3 }, "message": "Tests saved" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `400`  | Validation failed |
| `401`  | Not authenticated |

---

## `POST /api/onboarding/social-links`

Save step 4 — social and professional links. Replaces all existing entries.

### Request Body

```json
{
  "entries": [
    { "platform": "linkedin", "url": "https://linkedin.com/in/johndoe" },
    { "platform": "github",   "url": "https://github.com/johndoe"      }
  ]
}
```

`platform`: `"linkedin"` | `"github"` | `"twitter"` | `"portfolio"` | `"facebook"` | `"other"`

### Response `200`

```json
{ "data": { "currentStep": 4 }, "message": "Social links saved" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `400`  | Validation failed |
| `401`  | Not authenticated |

---

## `POST /api/onboarding/complete`

Finalize onboarding. Sets `onboarding: false` on the user record.

### Response `200`

```json
{ "data": { "onboarding": false }, "message": "Onboarding complete" }
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |
