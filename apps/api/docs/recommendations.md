# Recommendation Engine

## Overview

The recommendation engine ranks published scholarships for a student by calculating a **match score** (0–100%) based on how well the student's profile satisfies each scholarship's eligibility criteria.

V1 is **rule-based and computed at query time** — no ML, no pre-computed vectors. For each scholarship, each eligibility field is checked against the student's profile, a weighted score is accumulated, and the results are sorted by score descending.

Requires `requireAuth` + `requireOnboarding` (profile must exist).

---

## Scoring Model

### Fields and Weights

| Eligibility Field         | Profile Field      | Weight |
| ------------------------- | ------------------ | ------ |
| `degree_level`            | `degree_level`     | 30     |
| `min_gpa` / `max_gpa`     | `gpa`              | 25     |
| `field_of_study`          | `field_of_study`   | 20     |
| `nationality`             | `nationality`      | 15     |
| `gender`                  | `gender`           | 5      |
| `min_age` / `max_age`     | `date_of_birth`    | 5      |

Total weight = 100. Score = sum of points earned. A score of 100 means the student satisfies every stated eligibility requirement.

`financial_need` is **not scored in V1** — it is not collected during student onboarding. All scholarships with `financial_need = true` are treated as a match on this field.

---

### Match Rules Per Field

#### `degree_level` — 30 points

| Scholarship value | Outcome                      | Points |
| ----------------- | ---------------------------- | ------ |
| `null`            | Open to all degree levels    | 30     |
| matches profile   | Exact match                  | 30     |
| no match          | Ineligible                   | 0      |

#### `gpa` — 25 points

| Condition                              | Points |
| -------------------------------------- | ------ |
| Both `min_gpa` and `max_gpa` are null  | 25     |
| Profile GPA is within [min, max]       | 25     |
| Profile GPA is below `min_gpa`         | 0      |
| Profile GPA is above `max_gpa`         | 0      |

When only one bound is set (e.g. `min_gpa = 3.0`, `max_gpa = null`), only the set bound is checked.

#### `field_of_study` — 20 points

| Scholarship value            | Outcome                           | Points |
| ---------------------------- | --------------------------------- | ------ |
| `null`                       | Open to all fields                | 20     |
| case-insensitive match       | Field matches                     | 20     |
| no match                     | Ineligible                        | 0      |

#### `nationality` — 15 points

| Scholarship value            | Outcome                           | Points |
| ---------------------------- | --------------------------------- | ------ |
| `null` or `"any"`            | Open to all nationalities         | 15     |
| case-insensitive match       | Nationality matches               | 15     |
| no match                     | Ineligible                        | 0      |

#### `gender` — 5 points

| Scholarship value   | Outcome                   | Points |
| ------------------- | ------------------------- | ------ |
| `null` or `"any"`   | Open to all genders       | 5      |
| matches profile     | Gender matches            | 5      |
| no match            | Ineligible                | 0      |

Students with `gender = "prefer_not_to_say"` are treated the same as a non-match against a specific gender requirement. Scholarships with `gender = null / "any"` still award full points.

#### `age` — 5 points

Age is calculated at query time from `user_profiles.date_of_birth`:

```ts
const ageYears = differenceInYears(new Date(), profile.dateOfBirth)
```

| Condition                              | Points |
| -------------------------------------- | ------ |
| Both `min_age` and `max_age` are null  | 5      |
| Age is within [min, max]               | 5      |
| Age is outside the range               | 0      |

---

### Score Calculation

```ts
function calculateMatchScore(profile: UserProfile, scholarship: Scholarship): number {
  let score = 0

  // degree_level (30 pts)
  if (!scholarship.degreeLevel || scholarship.degreeLevel === profile.degreeLevel) {
    score += 30
  }

  // gpa (25 pts)
  const gpaOk =
    (!scholarship.minGpa || profile.gpa >= scholarship.minGpa) &&
    (!scholarship.maxGpa || profile.gpa <= scholarship.maxGpa)
  if (!scholarship.minGpa && !scholarship.maxGpa) score += 25
  else if (gpaOk) score += 25

  // field_of_study (20 pts)
  if (
    !scholarship.fieldOfStudy ||
    scholarship.fieldOfStudy.toLowerCase() === profile.fieldOfStudy?.toLowerCase()
  ) {
    score += 20
  }

  // nationality (15 pts)
  if (
    !scholarship.nationality ||
    scholarship.nationality === 'any' ||
    scholarship.nationality.toLowerCase() === profile.nationality?.toLowerCase()
  ) {
    score += 15
  }

  // gender (5 pts)
  if (
    !scholarship.gender ||
    scholarship.gender === 'any' ||
    scholarship.gender === profile.gender
  ) {
    score += 5
  }

  // age (5 pts)
  const age = differenceInYears(new Date(), profile.dateOfBirth)
  const ageOk =
    (!scholarship.minAge || age >= scholarship.minAge) &&
    (!scholarship.maxAge || age <= scholarship.maxAge)
  if (!scholarship.minAge && !scholarship.maxAge) score += 5
  else if (ageOk) score += 5

  return score // 0–100
}
```

This function lives in `src/app/recommendations/recommendations.service.ts`. It is pure — no DB calls, just arithmetic — so it is easy to test.

---

## API Routes

### `GET /api/recommendations`

Return published scholarships sorted by match score, highest first.

**Auth:** `requireAuth` + `requireOnboarding`

**Query params:**

| Param      | Type   | Default | Notes                                                   |
| ---------- | ------ | ------- | ------------------------------------------------------- |
| `minScore` | int    | `0`     | Exclude scholarships with score below this threshold    |
| `type`     | string | —       | `internal`, `external`                                  |
| `page`     | int    | `1`     |                                                         |
| `limit`    | int    | `20`    | Max `100`                                               |

**Business rules:**

- Only `published` internal scholarships and all external scholarships are scored.
- External scholarships are scored against eligibility fields if present; `source_url` is always returned.
- Scholarships with `matchScore = 0` are included unless filtered out by `minScore`.
- `total` in `meta` reflects the count after `minScore` filtering.

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "title": "Global STEM Scholarship 2025",
      "type": "internal",
      "matchScore": 95,
      "coverImageUrl": "https://...",
      "amount": "5000.00",
      "currency": "USD",
      "deadline": "2025-12-31T23:59:00Z",
      "agency": { "id": "clz...", "name": "Global Scholars Foundation", "logoUrl": "https://..." },
      "eligibility": {
        "degreeLevel": "bachelor",
        "fieldOfStudy": "Computer Science",
        "nationality": "any",
        "gender": "any",
        "minGpa": 3.5,
        "financialNeed": false
      }
    }
  ],
  "meta": { "total": 18, "page": 1, "limit": 20 },
  "message": "Recommendations fetched"
}
```

**Errors:**

| Status | Condition                              |
| ------ | -------------------------------------- |
| `401`  | Not authenticated                      |
| `403`  | Onboarding not completed               |

---

### `GET /api/recommendations/:id/score`

Get the match score for a single scholarship. Useful when a student views a scholarship detail page — the frontend can show a match score badge without fetching the full recommendation list.

**Auth:** `requireAuth` + `requireOnboarding`

**Response `200`:**

```json
{
  "data": {
    "scholarshipId": "clz...",
    "matchScore": 75,
    "breakdown": {
      "degreeLevel": { "points": 30, "max": 30, "matched": true },
      "gpa":         { "points": 25, "max": 25, "matched": true },
      "fieldOfStudy":{ "points": 0,  "max": 20, "matched": false },
      "nationality": { "points": 15, "max": 15, "matched": true },
      "gender":      { "points": 5,  "max": 5,  "matched": true },
      "age":         { "points": 0,  "max": 5,  "matched": false }
    }
  },
  "message": "Match score calculated"
}
```

The `breakdown` object lets the frontend show exactly why the score is what it is ("You don't match the field of study requirement").

**Errors:**

| Status | Condition                                           |
| ------ | --------------------------------------------------- |
| `401`  | Not authenticated                                   |
| `403`  | Onboarding not completed                            |
| `404`  | Scholarship not found or not visible to students    |

---

## Performance Notes

- V1 loads all eligible scholarships from the DB and scores them in application memory. This is acceptable for small-to-medium scholarship counts (hundreds to low thousands).
- If the scholarship count grows large (tens of thousands of external scholarships), add a pre-filter step: use DB-level eligibility filters to narrow candidates before scoring in memory.
- Do not cache recommendation results per user — profile and scholarship data change. Query time scoring is fast enough for V1.

---

## Upgrade Path (V2 — not implemented)

When rule-based scoring is not precise enough:

- Add preference fields to the profile (e.g. scholarship type preference, preferred country of study).
- Add implicit signals (scholarships viewed, applied to).
- Replace the point-sum model with a weighted cosine similarity or a lightweight ML model.
- Pre-compute scores in the background via a BullMQ job triggered on profile update or new scholarship publish.

> V2 is out of scope for the current project phase.

---

## Module Location

```text
src/app/recommendations/
├── recommendations.route.ts
├── recommendations.controller.ts
├── recommendations.service.ts   ← calculateMatchScore lives here
└── recommendations.schema.ts
```

Registered at `/api/recommendations` in `src/app.ts`.
