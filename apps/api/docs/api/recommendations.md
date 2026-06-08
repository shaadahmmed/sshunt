# API — /api/recommendations

Phase 5. Match-score ranked scholarship recommendations for the authenticated student.

All routes require `requireAuth` + `requireOnboarding` (profile must be complete).

Scoring is computed at query time against published scholarships. Each scholarship is evaluated on
up to six fields; fields with no constraint on the scholarship award full points (open to all).

## Scoring Model

| Field | Profile field | Max points | Condition for full points |
| ----- | ------------- | ---------- | ------------------------- |
| `degreeLevel` | `user_profiles.degree_level` | 30 | Scholarship has no level constraint, or exact match |
| `fieldOfStudy` | `user_profiles.field_of_study` | 20 | Scholarship has no field constraint, or case-insensitive match |
| `country` | `user_profiles.nationality` | 15 | Scholarship has no country constraint, or case-insensitive match |
| `gpa` | *(no constraint on current scholarships)* | 25 | Always awarded |
| `gender` | *(no constraint on current scholarships)* | 5 | Always awarded |
| `age` | *(no constraint on current scholarships)* | 5 | Always awarded |

Total = 100. Minimum achievable score = 35 (degree + field + country all mismatch).

---

## `GET /api/recommendations`

Return published scholarships sorted by match score, highest first.

**Auth:** `requireAuth` + `requireOnboarding`

### Query Parameters

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Results per page (max 100) |
| `minScore` | number | `0` | Exclude scholarships with score below this threshold (0–100) |

### Response `200`

```json
{
  "data": [
    {
      "id": "cuid",
      "agencyUserId": "user-cuid",
      "title": "Global Excellence Scholarship",
      "description": "Full-ride for STEM graduates.",
      "status": "published",
      "country": "USA",
      "fieldOfStudy": "Engineering",
      "degreeLevel": "master",
      "amount": "25000.00",
      "currency": "USD",
      "deadline": "2026-09-01T00:00:00.000Z",
      "eligibilityCriteria": "Minimum GPA 3.5.",
      "requirements": "Transcript, two letters.",
      "maxApplicants": 50,
      "currentApplicants": 12,
      "createdAt": "2026-06-01T10:00:00.000Z",
      "updatedAt": "2026-06-01T10:00:00.000Z",
      "matchScore": 95
    }
  ],
  "meta": { "total": 18, "page": 1, "limit": 20, "totalPages": 1 },
  "message": "Recommendations fetched"
}
```

`total` reflects the count after `minScore` filtering. `matchScore` is in the range 0–100.

### Errors

| Status | Reason |
| ------ | ------ |
| `401` | Not authenticated |
| `403` | Onboarding not completed |

---

## `GET /api/recommendations/:id/score`

Get the match score and per-field breakdown for a single scholarship. Useful for displaying
a score badge on a scholarship detail page without fetching the full recommendation list.

**Auth:** `requireAuth` + `requireOnboarding`

### Response `200`

```json
{
  "data": {
    "scholarshipId": "cuid",
    "matchScore": 75,
    "breakdown": {
      "degreeLevel":  { "points": 30, "max": 30, "matched": true },
      "fieldOfStudy": { "points":  0, "max": 20, "matched": false },
      "country":      { "points": 15, "max": 15, "matched": true },
      "gpa":          { "points": 25, "max": 25, "matched": true },
      "gender":       { "points":  5, "max":  5, "matched": true },
      "age":          { "points":  5, "max":  5, "matched": true }
    }
  },
  "message": "Match score calculated"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401` | Not authenticated |
| `403` | Onboarding not completed |
| `404` | Scholarship not found or not published |
