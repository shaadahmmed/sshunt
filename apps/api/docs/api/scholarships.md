# API — /api/scholarships and /api/agency/scholarships

Phase 4. Two separate route groups:

- **Student browse** — `GET /api/scholarships`, `GET /api/scholarships/:scholarshipId`, `POST /api/scholarships/:scholarshipId/apply`
- **Agency management** — `/api/agency/scholarships/*` (requires `scholarship: ['create']` permission)

---

## `GET /api/scholarships`

List all published scholarships with optional filters.

**Auth:** `requireAuth`

### Query Parameters

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Results per page (max 100) |
| `country` | string | — | Case-insensitive partial match |
| `fieldOfStudy` | string | — | Case-insensitive partial match |
| `degreeLevel` | string | — | Case-insensitive partial match |
| `search` | string | — | Matches title or description |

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
      "eligibilityCriteria": null,
      "requirements": null,
      "maxApplicants": 50,
      "currentApplicants": 12,
      "createdAt": "2026-06-01T10:00:00.000Z",
      "updatedAt": "2026-06-01T10:00:00.000Z"
    }
  ],
  "meta": { "total": 1, "page": 1, "limit": 20, "totalPages": 1 },
  "message": "Scholarships retrieved"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Invalid query parameters |
| `401` | Not authenticated |

---

## `GET /api/scholarships/:scholarshipId`

Get a single published scholarship by ID.

**Auth:** `requireAuth`

### Response `200`

```json
{
  "data": {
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
    "eligibilityCriteria": "Minimum GPA 3.5, STEM field.",
    "requirements": "Transcript, two recommendation letters.",
    "maxApplicants": 50,
    "currentApplicants": 12,
    "createdAt": "2026-06-01T10:00:00.000Z",
    "updatedAt": "2026-06-01T10:00:00.000Z"
  },
  "message": "Scholarship retrieved"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401` | Not authenticated |
| `404` | Scholarship not found or not published |

---

## `POST /api/scholarships/:scholarshipId/apply`

Submit an application to a published scholarship.

**Auth:** `requireAuth`
**Permission:** `scholarshipApplication: ['create']` (user role)

### Request Body

```json
{ "documentsUrl": "https://drive.google.com/my-portfolio" }
```

| Field | Type | Required |
| ----- | ---- | -------- |
| `documentsUrl` | string (URL) or null | No |

### Response `201`

```json
{
  "data": {
    "id": "cuid",
    "scholarshipId": "scholarship-cuid",
    "studentUserId": "student-cuid",
    "agencyUserId": "agency-cuid",
    "documentsUrl": "https://drive.google.com/my-portfolio",
    "status": "pending",
    "notes": null,
    "reviewedAt": null,
    "createdAt": "2026-06-05T12:00:00.000Z",
    "updatedAt": "2026-06-05T12:00:00.000Z"
  },
  "message": "Application submitted"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | `documentsUrl` is not a valid URL |
| `400` | Scholarship has reached maximum applicants |
| `401` | Not authenticated |
| `403` | Not a student role |
| `404` | Scholarship not found or not published |
| `409` | Already applied to this scholarship |

---

**Agency management routes** — all require `requireAuth` + `scholarship: ['create']` permission.

---

## `POST /api/agency/scholarships`

Create a scholarship. Starts as `draft`.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Request Body

```json
{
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
  "maxApplicants": 50
}
```

`title` and `description` are required. All other fields are optional.

### Response `201`

Returns created scholarship inside `{ "data": ..., "message": "Scholarship created" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Validation failed |

---

## `GET /api/agency/scholarships/stats`

Dashboard statistics for the caller's scholarships.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `200`

```json
{
  "data": {
    "total": 10,
    "draft": 3,
    "published": 5,
    "closed": 2,
    "expired": 0,
    "totalApplications": 47
  },
  "message": "Stats retrieved"
}
```

---

## `GET /api/agency/scholarships`

List the caller's own scholarships (all statuses).

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Query Parameters

| Param | Type | Description |
| ----- | ---- | ----------- |
| `page` | number | Default `1` |
| `limit` | number | Default `20`, max `100` |
| `status` | `draft \| published \| closed \| expired` | Filter by status |

### Response `200`

```json
{
  "data": [...],
  "meta": { "total": 10, "page": 1, "limit": 20, "totalPages": 1 },
  "message": "Scholarships retrieved"
}
```

---

## `GET /api/agency/scholarships/:id`

Get one scholarship with its application count.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `200`

```json
{
  "data": {
    "scholarship": { "...all scholarship fields..." },
    "applicationCount": 12
  },
  "message": "Scholarship retrieved"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `404` | Not found or not owned by caller |

---

## `PATCH /api/agency/scholarships/:id`

Update a scholarship. Cannot update `closed` or `expired` scholarships.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Request Body

Any subset of the create fields (all optional).

### Response `200`

Returns updated scholarship inside `{ "data": ..., "message": "Scholarship updated" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Scholarship is closed or expired |
| `404` | Not found |

---

## `PATCH /api/agency/scholarships/:id/publish`

Move a `draft` scholarship to `published`.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `200`

Returns updated scholarship inside `{ "data": ..., "message": "Scholarship published" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Only draft scholarships can be published |
| `404` | Not found |

---

## `PATCH /api/agency/scholarships/:id/close`

Move a `published` scholarship to `closed`.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `200`

Returns updated scholarship inside `{ "data": ..., "message": "Scholarship closed" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Only published scholarships can be closed |
| `404` | Not found |

---

## `DELETE /api/agency/scholarships/:id`

Delete a `draft` scholarship.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `204`

No body.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Only draft scholarships can be deleted |
| `404` | Not found |

---

**Agency application review routes** — require same `scholarship: ['create']` permission.

---

## `GET /api/agency/scholarships/:id/applications`

List applications for a specific scholarship.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Query Parameters

| Param | Type | Description |
| ----- | ---- | ----------- |
| `page` | number | Default `1` |
| `limit` | number | Default `20`, max `100` |
| `status` | `pending \| under_review \| accepted \| rejected \| waitlisted` | Filter by status |

### Response `200`

```json
{
  "data": [...],
  "meta": { "total": 12, "page": 1, "limit": 20, "totalPages": 1 },
  "message": "Applications retrieved"
}
```

---

## `GET /api/agency/scholarships/:id/applications/:appId`

Get a single application.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Response `200`

Returns the application inside `{ "data": ..., "message": "Application retrieved" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `404` | Application not found |

---

## `PATCH /api/agency/scholarships/:id/applications/:appId`

Review an application. Cannot re-review a finalised (`accepted` or `rejected`) application.

**Auth:** `requireAuth`
**Permission:** `scholarship: ['create']`

### Request Body

```json
{
  "status": "accepted",
  "notes": "Strong academic profile."
}
```

| Field | Type | Required |
| ----- | ---- | -------- |
| `status` | `pending \| under_review \| accepted \| rejected \| waitlisted` | Yes |
| `notes` | string or null | No |

### Response `200`

Returns updated application inside `{ "data": ..., "message": "Application updated" }`.

### Errors

| Status | Reason |
| ------ | ------ |
| `400` | Application already finalised |
| `404` | Not found |
