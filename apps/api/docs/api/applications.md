# API — /api/applications

Phase 4. Student-facing application tracking — list, view, and withdraw applications.

All routes require `requireAuth` + `scholarshipApplication: ['read']` permission (user role).

---

## `GET /api/applications`

List all applications submitted by the authenticated student.

**Auth:** `requireAuth`
**Permission:** `scholarshipApplication: ['read']`

### Query Parameters

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Results per page (max 100) |
| `status` | `pending \| under_review \| accepted \| rejected \| waitlisted` | — | Filter by status |

### Response `200`

```json
{
  "data": [
    {
      "id": "cuid",
      "status": "pending",
      "documentsUrl": "https://drive.google.com/my-portfolio",
      "notes": null,
      "reviewedAt": null,
      "createdAt": "2026-06-05T12:00:00.000Z",
      "updatedAt": "2026-06-05T12:00:00.000Z",
      "scholarship": {
        "id": "scholarship-cuid",
        "title": "Global Excellence Scholarship",
        "country": "USA",
        "fieldOfStudy": "Engineering",
        "degreeLevel": "master",
        "amount": "25000.00",
        "currency": "USD",
        "deadline": "2026-09-01T00:00:00.000Z",
        "status": "published"
      },
      "agencyName": "Global Scholars Agency"
    }
  ],
  "meta": { "total": 3, "page": 1, "limit": 20, "totalPages": 1 },
  "message": "Applications retrieved"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Invalid query parameters |
| `401` | Not authenticated |

---

## `GET /api/applications/:applicationId`

Get a single application with full scholarship details.

**Auth:** `requireAuth`
**Permission:** `scholarshipApplication: ['read']`

### Response `200`

```json
{
  "data": {
    "id": "cuid",
    "status": "under_review",
    "documentsUrl": "https://drive.google.com/my-portfolio",
    "notes": "Strong profile, moving to review.",
    "reviewedAt": "2026-06-06T08:00:00.000Z",
    "createdAt": "2026-06-05T12:00:00.000Z",
    "updatedAt": "2026-06-06T08:00:00.000Z",
    "scholarship": {
      "id": "scholarship-cuid",
      "title": "Global Excellence Scholarship",
      "description": "Full-ride for STEM graduates.",
      "country": "USA",
      "fieldOfStudy": "Engineering",
      "degreeLevel": "master",
      "amount": "25000.00",
      "currency": "USD",
      "deadline": "2026-09-01T00:00:00.000Z",
      "eligibilityCriteria": "Minimum GPA 3.5.",
      "requirements": "Transcript, two letters.",
      "status": "published"
    },
    "agencyName": "Global Scholars Agency"
  },
  "message": "Application retrieved"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401` | Not authenticated |
| `404` | Application not found |

---

## `DELETE /api/applications/:applicationId`

Withdraw a `pending` application. Only pending applications can be withdrawn.
Withdrawing decrements `currentApplicants` on the scholarship.

**Auth:** `requireAuth`
**Permission:** `scholarshipApplication: ['read']`

### Response `204`

No body.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Only pending applications can be withdrawn |
| `401` | Not authenticated |
| `404` | Application not found |
