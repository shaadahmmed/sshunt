# API Documentation

Base URL: `http://localhost:3000`

All authenticated routes require a valid session cookie set by Better-Auth after login.

---

## Health

### `GET /api/health`

Returns server status.

**Response `200`**
```json
{ "status": "ok" }
```

---

## Auth

All auth routes are handled by Better-Auth at `/api/auth/*`.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/sign-up/email` | Register with email & password |
| `POST` | `/api/auth/sign-in/email` | Login with email & password |
| `POST` | `/api/auth/sign-out` | Sign out current session |
| `GET` | `/api/auth/session` | Get current session & user |
| `GET` | `/api/auth/sign-in/social?provider=google` | Initiate Google OAuth |
| `POST` | `/api/auth/verify-email` | Verify email with token |
| `POST` | `/api/auth/phone-number/send-otp` | Send OTP to phone number |
| `POST` | `/api/auth/phone-number/verify` | Verify phone OTP |

> Refer to the [Better-Auth docs](https://better-auth.com) for full request/response shapes.

---

## User

### `PATCH /api/user/profile-picture`

Upload or replace the authenticated user's profile picture.

**Auth required:** Yes

**Request** — `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `avatar` | file | Yes | Image file (jpg, png, webp). Max 5 MB. |

**Response `200`**
```json
{ "message": "Profile picture updated successfully" }
```

---

## Onboarding

All onboarding routes require authentication. Use `GET /api/onboarding/status` on app load to resume an in-progress flow.

### Step flow

```
Step 0  →  POST /profile        →  Step 1
Step 1  →  POST /education      →  Step 2
Step 2  →  POST /test           →  Step 3
Step 3  →  POST /social-links   →  Step 4
Step 4  →  POST /complete       →  onboarding: false
```

`currentStep` only ever increases — re-submitting an earlier step does not reset progress.

---

### `GET /api/onboarding/status`

Returns the user's current onboarding state.

**Auth required:** Yes

**Response `200`**
```json
{
  "onboarding": true,
  "currentStep": 2
}
```

| Field | Type | Description |
|-------|------|-------------|
| `onboarding` | boolean | `true` while onboarding is in progress, `false` when complete |
| `currentStep` | number | Highest step the user has completed (0–4) |

---

### `POST /api/onboarding/profile`

Save basic profile information. Advances `currentStep` to 1.

**Auth required:** Yes

**Request body** — all fields optional

```json
{
  "bio": "I am a student looking for scholarships.",
  "dateOfBirth": "2000-01-15",
  "gender": "male",
  "nationality": "Bangladeshi",
  "nid": "1234567890",
  "passport": "AB1234567"
}
```

| Field | Type | Values |
|-------|------|--------|
| `bio` | string \| null | Free text |
| `dateOfBirth` | string \| null | ISO date `YYYY-MM-DD` |
| `gender` | string \| null | `"male"`, `"female"`, `"other"` |
| `nationality` | string \| null | Free text |
| `nid` | string \| null | National ID number |
| `passport` | string \| null | Passport number |

**Response `200`**
```json
{ "message": "Profile saved", "currentStep": 1 }
```

---

### `POST /api/onboarding/education`

Save education history. Replaces all existing education entries. Submit an empty array to skip. Advances `currentStep` to 2.

**Auth required:** Yes

**Request body**
```json
{
  "entries": [
    {
      "currentLevel": "undergraduate",
      "institution": "BUET",
      "subject": "Computer Science",
      "gpa": "3.85",
      "passingYear": 2023,
      "isCurrentlyStudying": false
    },
    {
      "currentLevel": "hsc",
      "institution": "Notre Dame College",
      "gpa": "5.00",
      "passingYear": 2018,
      "isCurrentlyStudying": false
    }
  ]
}
```

**Entry fields**

| Field | Type | Values |
|-------|------|--------|
| `currentLevel` | string \| null | `"ssc"`, `"hsc"`, `"undergraduate"`, `"postgraduate"`, `"phd"`, `"a-level"`, `"o-level"` |
| `institution` | string \| null | Institution name |
| `subject` | string \| null | Field/subject of study |
| `gpa` | string \| null | Numeric string, e.g. `"3.85"` |
| `passingYear` | number \| null | Four-digit year |
| `isCurrentlyStudying` | boolean | Defaults to `false` |

**Response `200`**
```json
{ "message": "Education saved", "currentStep": 2 }
```

---

### `POST /api/onboarding/test`

Save language/aptitude test scores. Upserts by `testName` — re-submitting the same test name overwrites it. Submit an empty array to skip. Advances `currentStep` to 3.

**Auth required:** Yes

**Request body**
```json
{
  "entries": [
    {
      "testName": "IELTS",
      "score": "7.5",
      "maxScore": "9.0",
      "takenAt": "2024-03-10T00:00:00.000Z",
      "expiresAt": "2026-03-10T00:00:00.000Z",
      "certificateUrl": "https://example.com/ielts-cert.pdf"
    },
    {
      "testName": "GRE",
      "score": "320",
      "maxScore": "340",
      "takenAt": "2024-06-01T00:00:00.000Z"
    }
  ]
}
```

**Entry fields**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `testName` | string | Yes | Unique per user — used as upsert key |
| `score` | string \| null | No | Numeric string |
| `maxScore` | string \| null | No | Numeric string |
| `takenAt` | ISO datetime \| null | No | Defaults to now |
| `expiresAt` | ISO datetime \| null | No | Certificate expiry |
| `certificateUrl` | string \| null | No | URL to uploaded certificate |

**Response `200`**
```json
{ "message": "Tests saved", "currentStep": 3 }
```

---

### `POST /api/onboarding/social-links`

Save social media profile links. Upserts by `platform` — re-submitting the same platform overwrites the URL. Submit an empty array to skip. Advances `currentStep` to 4.

**Auth required:** Yes

**Request body**
```json
{
  "entries": [
    { "platform": "linkedin", "url": "https://linkedin.com/in/username" },
    { "platform": "github", "url": "https://github.com/username" }
  ]
}
```

**Entry fields**

| Field | Type | Required |
|-------|------|----------|
| `platform` | string | Yes (upsert key) |
| `url` | string | Yes |

**Response `200`**
```json
{ "message": "Social links saved", "currentStep": 4 }
```

---

### `POST /api/onboarding/complete`

Marks onboarding as finished. Sets `onboarding: false` on the user record. Should be called after all steps are done.

**Auth required:** Yes

**Request body** — none

**Response `200`**
```json
{ "message": "Onboarding complete", "onboarding": false }
```

---

## Agency Onboarding

All agency onboarding routes require authentication. The agency user must have the `agency` role set before starting this flow.

### Agency step flow

```text
Step 0  →  POST /info      →  Step 1
Step 1  →  POST /details   →  Step 2
Step 2  →  POST /complete  →  onboarding: false
```

---

### `GET /api/agency-onboarding/status`

Returns the agency user's current onboarding state.

**Auth required:** Yes

**Response `200`**
```json
{
  "onboarding": true,
  "currentStep": 1
}
```

---

### `POST /api/agency-onboarding/info`

Save core agency information. All listed required fields must be present. Advances `currentStep` to 1.

**Auth required:** Yes

**Request body**
```json
{
  "agencyName": "Global Scholars Agency",
  "agencyDescription": "We help students find international scholarships.",
  "agencyRegistrationNumber": "REG-2024-00123",
  "agencyPhone": "+8801712345678",
  "agencyAddress": "123 Main Street, Dhaka, Bangladesh",
  "contactPersonName": "Rahim Uddin",
  "contactPersonPosition": "Director",
  "agencyWebsite": "https://globalscholars.com",
  "agencyType": "education_consultancy",
  "foundedYear": 2015
}
```

| Field | Type | Required |
|-------|------|----------|
| `agencyName` | string | Yes |
| `agencyDescription` | string | Yes |
| `agencyRegistrationNumber` | string | Yes |
| `agencyPhone` | string | Yes |
| `agencyAddress` | string | Yes |
| `contactPersonName` | string | Yes |
| `contactPersonPosition` | string | Yes |
| `agencyWebsite` | string \| null | No |
| `agencyType` | string \| null | No |
| `foundedYear` | number \| null | No |

**Response `200`**
```json
{ "message": "Agency info saved", "currentStep": 1 }
```

---

### `POST /api/agency-onboarding/details`

Save optional agency details. Requires the `/info` step to have been completed first. Advances `currentStep` to 2.

**Auth required:** Yes

**Request body** — all fields optional
```json
{
  "bio": "A trusted agency with 10 years of experience placing students abroad.",
  "licenseNumber": "LIC-2024-55678"
}
```

| Field           | Type           |
|-----------------|----------------|
| `bio`           | string \| null |
| `licenseNumber` | string \| null |

**Response `200`**
```json
{ "message": "Agency details saved", "currentStep": 2 }
```

**Error `400`** — if `/info` step not completed yet
```json
{ "message": "Complete agency info step first" }
```

---

### `POST /api/agency-onboarding/complete`

Marks agency onboarding as finished. Sets `onboarding: false` on the user record.

**Auth required:** Yes

**Request body** — none

**Response `200`**
```json
{ "message": "Onboarding complete", "onboarding": false }
```

---

## Scholarship Management

All routes require the `agency` role (or `admin`). Auth via session cookie.

### Status lifecycle

```text
draft  →  published  →  closed
```

Only `draft` scholarships can be published. Only `published` scholarships can be closed. Only `draft` scholarships can be deleted or edited freely.

---

### `POST /api/scholarship`

Create a new scholarship in `draft` status.

**Auth required:** Yes — agency/admin

**Request body**

| Field | Type | Required |
|-------|------|----------|
| `title` | string | Yes |
| `description` | string | Yes |
| `amount` | string \| null | No |
| `currency` | string | No (default `"USD"`) |
| `deadline` | ISO datetime \| null | No |
| `eligibilityCriteria` | string \| null | No |
| `requirements` | string \| null | No |
| `country` | string \| null | No |
| `fieldOfStudy` | string \| null | No |
| `degreeLevel` | string \| null | No |
| `maxApplicants` | number \| null | No |

**Response `201`** — full scholarship object with `status: "draft"`

---

### `GET /api/scholarship/stats`

Returns aggregate statistics for the agency's scholarships.

**Auth required:** Yes — agency/admin

**Response `200`**
```json
{
  "total": 10,
  "draft": 3,
  "published": 5,
  "closed": 2,
  "expired": 0,
  "totalApplications": 47
}
```

---

### `GET /api/scholarship`

List the agency's scholarships with pagination.

**Auth required:** Yes — agency/admin

**Query params**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page (max 100) |
| `status` | string | — | Filter: `draft`, `published`, `closed`, `expired` |

**Response `200`**
```json
{
  "data": [ ...scholarships ],
  "meta": { "total": 10, "page": 1, "limit": 20, "totalPages": 1 }
}
```

---

### `GET /api/scholarship/:id`

Get a single scholarship with its live application count.

**Auth required:** Yes — agency/admin

**Response `200`**
```json
{
  "scholarship": { ...scholarshipFields },
  "applicationCount": 12
}
```

**Error `404`** — scholarship not found or does not belong to agency

---

### `PATCH /api/scholarship/:id`

Update scholarship fields. Cannot update `closed` or `expired` scholarships.

**Auth required:** Yes — agency/admin

**Request body** — all fields optional (same fields as create)

**Response `200`** — updated scholarship object

**Error `400`** — scholarship is closed or expired

---

### `PATCH /api/scholarship/:id/publish`

Publish a draft scholarship. Applicants can now find and apply.

**Auth required:** Yes — agency/admin

**Response `200`** — scholarship with `status: "published"`

**Error `400`** — scholarship is not in `draft` status

---

### `PATCH /api/scholarship/:id/close`

Close a published scholarship. No new applications accepted.

**Auth required:** Yes — agency/admin

**Response `200`** — scholarship with `status: "closed"`

**Error `400`** — scholarship is not in `published` status

---

### `DELETE /api/scholarship/:id`

Permanently delete a draft scholarship.

**Auth required:** Yes — agency/admin

**Response `204`** — no content

**Error `400`** — scholarship is not in `draft` status

---

### `GET /api/scholarship/:id/applications`

List applications for a scholarship with pagination.

**Auth required:** Yes — agency/admin

**Query params**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page (max 100) |
| `status` | string | — | Filter: `pending`, `under_review`, `accepted`, `rejected`, `waitlisted` |

**Response `200`**
```json
{
  "data": [ ...applications ],
  "meta": { "total": 5, "page": 1, "limit": 20, "totalPages": 1 }
}
```

---

### `GET /api/scholarship/:id/applications/:appId`

Get a single application.

**Auth required:** Yes — agency/admin

**Response `200`** — full application object

**Error `404`** — application not found

---

### `PATCH /api/scholarship/:id/applications/:appId`

Review an application — change its status and optionally add notes. Cannot re-review an already accepted or rejected application.

**Auth required:** Yes — agency/admin

**Request body**

| Field | Type | Required |
|-------|------|----------|
| `status` | string | Yes — `pending`, `under_review`, `accepted`, `rejected`, `waitlisted` |
| `notes` | string \| null | No |

**Response `200`** — updated application with `reviewedAt` and `reviewedBy` set

**Error `400`** — application is already accepted or rejected

---

## Scholarship Browse (Student)

All routes require authentication. These endpoints expose only **published** scholarships.

### `GET /api/scholarships`

Browse published scholarships with optional filters.

**Auth required:** Yes

**Query params**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page (max 100) |
| `search` | string | — | Full-text search on title and description |
| `country` | string | — | Filter by country (partial match) |
| `fieldOfStudy` | string | — | Filter by field of study (partial match) |
| `degreeLevel` | string | — | Filter by degree level (partial match) |

**Response `200`**
```json
{
  "data": [ ...scholarships ],
  "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 }
}
```

---

### `GET /api/scholarships/:scholarshipId`

Get a single published scholarship.

**Auth required:** Yes

**Response `200`** — full scholarship object

**Error `404`** — scholarship not found or not published

---

### `POST /api/scholarships/:scholarshipId/apply`

Apply to a published scholarship. Requires the `user` role (`scholarshipApplication.create` permission).

**Auth required:** Yes — user role

**Request body** — all fields optional

| Field          | Type                 | Description                                         |
| -------------- | -------------------- | --------------------------------------------------- |
| `documentsUrl` | string (URL) \| null | Link to uploaded documents (CV, certificates, etc.) |

**Response `201`** — the created application object

**Error `400`** — scholarship has reached `maxApplicants`
**Error `404`** — scholarship not found or not published
**Error `409`** — you have already applied to this scholarship

---

## My Applications (Student)

All routes require authentication and the `scholarshipApplication.read` permission (granted to `user` and `agency` roles).

### `GET /api/applications`

List the authenticated student's own applications, joined with scholarship details.

**Auth required:** Yes

**Query params**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | `1` | Page number |
| `limit` | number | `20` | Items per page (max 100) |
| `status` | string | — | Filter: `pending`, `under_review`, `accepted`, `rejected`, `waitlisted` |

**Response `200`**
```json
{
  "data": [
    {
      "id": "uuid",
      "status": "under_review",
      "documentsUrl": null,
      "notes": null,
      "reviewedAt": null,
      "createdAt": "2025-01-10T...",
      "updatedAt": "2025-01-10T...",
      "scholarship": {
        "id": "uuid",
        "title": "Global Tech Excellence Scholarship",
        "country": "USA",
        "fieldOfStudy": "Computer Science",
        "degreeLevel": "undergraduate",
        "amount": "5000.00",
        "currency": "USD",
        "deadline": "2025-12-31T..."
      },
      "agencyName": "Global Scholars Agency"
    }
  ],
  "meta": { "total": 3, "page": 1, "limit": 20, "totalPages": 1 }
}
```

---

### `GET /api/applications/:applicationId`

Get a single application with full scholarship details and current status.

**Auth required:** Yes

**Response `200`** — application object with embedded `scholarship` (includes description, eligibility criteria, requirements)

**Error `404`** — application not found

---

### `DELETE /api/applications/:applicationId`

Withdraw a pending application. Only `pending` applications can be withdrawn. On success, `currentApplicants` on the scholarship is decremented.

**Auth required:** Yes

**Response `204`** — no content

**Error `400`** — application is not in `pending` status
**Error `404`** — application not found

---

## Agency Application Review

See [Scholarship Management → Applications](#get-apischolarshipidapplications) for the agency-side review endpoints (`GET`, `PATCH` on `/api/scholarship/:id/applications/:appId`).

---

## User Profile

All routes require authentication.

### `GET /api/user/profile`

Returns the authenticated user's full profile including education, test scores, and social links.

**Auth required:** Yes

**Response `200`**
```json
{
  "id": "user_id",
  "name": "Jane Doe",
  "email": "jane@example.com",
  "image": "https://...",
  "username": "janedoe",
  "role": "user",
  "bio": "Student looking for scholarships.",
  "dateOfBirth": "2000-01-15",
  "gender": "female",
  "nationality": "Bangladeshi",
  "nid": "1234567890",
  "passport": "AB1234567",
  "educations": [ ...educationEntries ],
  "tests": [ ...testEntries ],
  "socialLinks": [ ...socialLinkEntries ]
}
```

---

### `PATCH /api/user/profile`

Update the authenticated user's basic profile fields. Only provided fields are changed.

**Auth required:** Yes

**Request body** — all fields optional (same shape as onboarding profile step)

| Field | Type | Values |
| ------- | ------ | -------- |
| `bio` | string \| null | Free text |
| `dateOfBirth` | string \| null | ISO date `YYYY-MM-DD` |
| `gender` | string \| null | `"male"`, `"female"`, `"other"` |
| `nationality` | string \| null | Free text |
| `nid` | string \| null | National ID |
| `passport` | string \| null | Passport number |

**Response `200`** — full profile object (same shape as `GET /api/user/profile`)

---

### `PATCH /api/user/education`

Replace all education entries for the user. Submit an empty array to clear.

**Auth required:** Yes

**Request body**
```json
{ "entries": [ ...educationEntries ] }
```

**Response `200`** — updated array of education entries

---

### `PATCH /api/user/tests`

Upsert test score entries by `testName`.

**Auth required:** Yes

**Request body**
```json
{ "entries": [ ...testEntries ] }
```

**Response `200`** — updated array of test entries

---

### `PATCH /api/user/social-links`

Upsert social link entries by `platform`.

**Auth required:** Yes

**Request body**
```json
{ "entries": [ { "platform": "linkedin", "url": "https://linkedin.com/in/..." } ] }
```

**Response `200`** — updated array of social link entries

---

## Agency Profile

All routes require authentication and the `agency` (or `admin`) role.

### `GET /api/agency/profile`

Returns the authenticated agency user's full profile.

**Auth required:** Yes — agency/admin

**Response `200`**
```json
{
  "id": "user_id",
  "name": "Agency Admin",
  "email": "agency@example.com",
  "image": null,
  "agencyName": "Global Scholars Agency",
  "agencyDescription": "We help students find scholarships.",
  "agencyPhone": "+8801712345678",
  "agencyAddress": "123 Main Street, Dhaka",
  "agencyWebsite": "https://globalscholars.com",
  "contactPersonName": "Rahim Uddin",
  "contactPersonPosition": "Director",
  "agencyRegistrationNumber": "REG-2024-00123",
  "bio": "10 years of experience.",
  "foundedYear": 2015,
  "licenseNumber": "LIC-2024-55678",
  "agencyType": "education_consultancy"
}
```

**Error `404`** — agency profile not found (onboarding not completed)

---

### `PATCH /api/agency/profile`

Update the agency profile. Only provided fields are changed.

**Auth required:** Yes — agency/admin

**Request body** — all fields optional (same fields as agency onboarding)

| Field | Type | Required |
| ------- | ------ | ---------- |
| `agencyName` | string | No |
| `agencyDescription` | string | No |
| `agencyRegistrationNumber` | string | No |
| `agencyPhone` | string | No |
| `agencyAddress` | string | No |
| `contactPersonName` | string | No |
| `contactPersonPosition` | string | No |
| `agencyWebsite` | string \| null | No |
| `agencyType` | string \| null | No |
| `foundedYear` | number \| null | No |
| `bio` | string \| null | No |
| `licenseNumber` | string \| null | No |

**Response `200`** — updated agency profile object

**Error `404`** — agency profile not found

---

## Error Responses

All endpoints return errors in this shape:

```json
{
  "status": 400,
  "message": "Validation Error",
  "details": [
    {
      "code": "invalid_type",
      "path": ["entries", 0, "testName"],
      "message": "Required"
    }
  ]
}
```

| Status | Meaning |
|--------|---------|
| `400` | Validation error — check `details` for field-level issues |
| `401` | Unauthorized — no valid session |
| `404` | Route not found |
| `500` | Internal server error |
