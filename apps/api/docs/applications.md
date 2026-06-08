# Applications

## Overview

Applications are for **internal scholarships only**. External scholarships have no in-app application — the student is redirected to `source_url`.

A scholarship defines one or more **steps**. The agency reviews the student's application step by step, in order. The application advances to the next step only after the current step is approved. If all steps are approved, the application is accepted and the student is automatically marked as alumni.

---

## Status Lifecycles

### Application Status

```text
pending → in_review → accepted
                   ↘ rejected
```

| Status      | Meaning                                                   |
| ----------- | --------------------------------------------------------- |
| `pending`   | Submitted, not yet looked at by the agency                |
| `in_review` | Agency has opened the application and is reviewing        |
| `accepted`  | All steps approved — student becomes alumni automatically |
| `rejected`  | Agency rejected at some step                              |

### Step Status

```text
pending → in_review → approved
                   ↘ awaiting_document → (student uploads) → in_review
                   ↘ rejected
```

| Status              | Meaning                                                       |
| ------------------- | ------------------------------------------------------------- |
| `pending`           | Not yet reached (waiting for prior steps to complete)         |
| `in_review`         | Agency is actively reviewing this step                        |
| `awaiting_document` | Agency requested an additional document from the student      |
| `approved`          | Agency approved this step                                     |
| `rejected`          | Agency rejected at this step — application also set to rejected|

---

## Flows

### Student Submits Application

```text
1. Student clicks Apply on a published internal scholarship
   POST /api/applications  { scholarshipId }
2. Backend:
   a. Checks: scholarship is published, student not already applied
   b. Creates applications row (status: pending, current_step_order: 1)
   c. Creates one application_step_progress row per scholarship step (all status: pending)
3. Application is now visible in student's application list
```

### Agency Reviews Application

```text
1. Agency sees new application in their list (status: pending)
2. Agency opens it → PATCH /api/agency/applications/:id/steps/:stepId/review
   { action: 'start_review' }
   → step status: in_review, application status: in_review
3a. Step approved:
    { action: 'approve' }
    → step status: approved
    → if more steps remain: current_step_order++, next step stays pending
    → if last step: application status = accepted
                    user_profiles.is_alumni = true (see Alumni Trigger below)
3b. Document requested:
    { action: 'request_document', reviewerNote: 'Please upload your transcript' }
    → step status: awaiting_document
    → student notified (in-app + email)
    → student uploads document → step returns to in_review
3c. Step rejected:
    { action: 'reject', reviewerNote: 'Transcript GPA does not meet the minimum requirement' }
    → step status: rejected
    → application status: rejected, rejected_at_step = current_step_order
    → student notified (in-app + email)
4. Entire application rejected at any time:
   PATCH /api/agency/applications/:id/reject  { reason }
   → application status: rejected, rejected_at_step = current_step_order
   → student notified (in-app + email)
```

---

## Alumni Auto-Marking Trigger

When the agency approves the **last step** of an application:

```ts
// Inside application service — approveStep()
if (allStepsApproved) {
  await db.update(applications)
    .set({ status: 'accepted' })
    .where(eq(applications.id, applicationId))

  await db.update(userProfiles)
    .set({ isAlumni: true })
    .where(eq(userProfiles.userId, application.userId))

  // Notify student
  await notificationQueue.add('application-accepted', {
    userId: application.userId,
    scholarshipTitle: scholarship.title,
  })
}
```

`is_alumni` is **only set here** — it is never manually toggled via any API.

---

## API Routes

### Student Routes

---

#### `POST /api/applications`

Apply to an internal scholarship.

**Auth:** `requireAuth` + `requireOnboarding`

**Request body:**

```json
{ "scholarshipId": "clz..." }
```

**Business rules:**

- Scholarship must exist, be `published`, and be `internal`.
- Student must not already have an application for this scholarship — return `409`.
- Scholarship must not be `closed` — return `409`.

**Response `201`:**

```json
{
  "data": {
    "id": "clz...",
    "scholarshipId": "clz...",
    "status": "pending",
    "currentStepOrder": 1,
    "steps": [
      { "stepId": "clz...", "stepOrder": 1, "title": "Submit Transcript", "status": "pending", "requiresDocument": true },
      { "stepId": "clz...", "stepOrder": 2, "title": "Interview", "status": "pending", "requiresDocument": false }
    ],
    "createdAt": "2025-06-01T10:00:00Z"
  },
  "message": "Application submitted"
}
```

**Errors:**

| Status | Condition                                             |
| ------ | ----------------------------------------------------- |
| `400`  | Scholarship is external or not found                  |
| `403`  | Onboarding not completed                              |
| `409`  | Already applied, or scholarship is closed             |

---

#### `GET /api/applications`

List the current student's applications.

**Auth:** `requireAuth`

**Query params:**

| Param    | Type   | Notes                                        |
| -------- | ------ | -------------------------------------------- |
| `status` | string | `pending`, `in_review`, `accepted`, `rejected`|
| `page`   | int    | Default `1`                                  |
| `limit`  | int    | Default `20`                                 |

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "status": "in_review",
      "currentStepOrder": 2,
      "scholarship": {
        "id": "clz...",
        "title": "Global STEM Scholarship 2025",
        "coverImageUrl": "https://...",
        "deadline": "2025-12-31T23:59:00Z"
      },
      "createdAt": "2025-06-01T10:00:00Z"
    }
  ],
  "meta": { "total": 3, "page": 1, "limit": 20 },
  "message": "Applications fetched"
}
```

---

#### `GET /api/applications/:id`

Get full application detail with per-step progress.

**Auth:** `requireAuth`

**Business rules:**

- Student can only view their own application — return `403` if `application.userId !== req.user.id`.

**Response `200`:**

```json
{
  "data": {
    "id": "clz...",
    "status": "in_review",
    "currentStepOrder": 2,
    "rejectionReason": null,
    "rejectedAtStep": null,
    "scholarship": {
      "id": "clz...",
      "title": "Global STEM Scholarship 2025"
    },
    "steps": [
      {
        "stepId": "clz...",
        "stepOrder": 1,
        "title": "Submit Transcript",
        "requiresDocument": true,
        "status": "approved",
        "reviewerNote": null,
        "reviewedAt": "2025-06-03T09:00:00Z",
        "documents": [
          { "id": "clz...", "documentLabel": "Transcript", "cloudinaryUrl": "https://...", "submittedAt": "2025-06-02T11:00:00Z" }
        ]
      },
      {
        "stepId": "clz...",
        "stepOrder": 2,
        "title": "Interview",
        "requiresDocument": false,
        "status": "pending",
        "reviewerNote": null,
        "reviewedAt": null,
        "documents": []
      }
    ]
  },
  "message": "Application fetched"
}
```

**Errors:**

| Status | Condition                                   |
| ------ | ------------------------------------------- |
| `403`  | Application belongs to another user         |
| `404`  | Not found                                   |

---

#### `POST /api/applications/:id/steps/:stepId/document`

Upload a document for a step that is in `awaiting_document` status.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data`

**Request fields:**

| Field           | Type   | Required | Notes                                  |
| --------------- | ------ | -------- | -------------------------------------- |
| `document`      | file   | yes      | The document file                      |
| `documentLabel` | string | yes      | e.g. "Official Transcript"             |

**Business rules:**

- Application must belong to the current user.
- The step must be in `awaiting_document` status — return `409` otherwise.
- File uploaded to `scholarship-hunt/applications/` on Cloudinary.
- After upload, step status is set back to `in_review`.
- Agency is notified: in-app notification that the student has submitted the requested document.

**Response `201`:**

```json
{
  "data": {
    "documentId": "clz...",
    "documentLabel": "Official Transcript",
    "cloudinaryUrl": "https://...",
    "submittedAt": "2025-06-02T11:00:00Z",
    "stepStatus": "in_review"
  },
  "message": "Document submitted"
}
```

**Errors:**

| Status | Condition                                         |
| ------ | ------------------------------------------------- |
| `403`  | Application belongs to another user               |
| `404`  | Application or step not found                     |
| `409`  | Step is not in `awaiting_document` status         |

---

### Agency Routes

All agency application routes require `requireAuth` + `requireApprovedAgency`. The agency can only access applications for their own scholarships — enforced by joining through `scholarships.agency_id`.

---

#### `GET /api/agency/applications`

List all applications for this agency's scholarships.

**Auth:** `requireAuth` + `requirePermission({ scholarshipApplication: ['read'] })` + `requireApprovedAgency`

**Query params:**

| Param           | Type   | Notes                                                  |
| --------------- | ------ | ------------------------------------------------------ |
| `scholarshipId` | string | Filter by specific scholarship                         |
| `status`        | string | `pending`, `in_review`, `accepted`, `rejected`         |
| `page`          | int    | Default `1`                                            |
| `limit`         | int    | Default `20`                                           |

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "status": "pending",
      "currentStepOrder": 1,
      "scholarship": { "id": "clz...", "title": "Global STEM Scholarship 2025" },
      "student": { "id": "clz...", "name": "John Doe", "email": "john@example.com" },
      "createdAt": "2025-06-01T10:00:00Z"
    }
  ],
  "meta": { "total": 14, "page": 1, "limit": 20 },
  "message": "Applications fetched"
}
```

---

#### `GET /api/agency/applications/:id`

Get full application detail including all step progress and uploaded documents.

**Auth:** `requireAuth` + `requirePermission({ scholarshipApplication: ['read'] })` + `requireApprovedAgency`

**Business rules:**

- Application must belong to a scholarship owned by this agency — return `403` otherwise.

**Response `200`:** same shape as `GET /api/applications/:id` plus student profile fields.

---

#### `PATCH /api/agency/applications/:id/steps/:stepId/review`

Update the status of a step.

**Auth:** `requireAuth` + `requirePermission({ scholarshipApplication: ['update'] })` + `requireApprovedAgency`

**Request body:**

```json
{
  "action": "approve" | "request_document" | "reject" | "start_review",
  "reviewerNote": "string (required for request_document and reject)"
}
```

**Actions and effects:**

| Action              | Step status after        | Application effect                                   |
| ------------------- | ------------------------ | ---------------------------------------------------- |
| `start_review`      | `in_review`              | Application status → `in_review` (if still `pending`)|
| `approve`           | `approved`               | Advance to next step, or accept application + mark alumni if last |
| `request_document`  | `awaiting_document`      | Student notified to upload document                  |
| `reject`            | `rejected`               | Application status → `rejected`, `rejected_at_step` set |

**Business rules:**

- Can only act on the `current_step_order` step. Attempting to review a future or past step → `409`.
- `reviewerNote` is required for `request_document` and `reject`.
- Step must be in an actionable status for the action being taken:
  - `start_review`: step must be `pending`
  - `approve` / `request_document` / `reject`: step must be `in_review`

**Response `200`:**

```json
{
  "data": {
    "stepId": "clz...",
    "stepStatus": "approved",
    "applicationStatus": "in_review",
    "currentStepOrder": 2
  },
  "message": "Step reviewed"
}
```

**Errors:**

| Status | Condition                                                       |
| ------ | --------------------------------------------------------------- |
| `400`  | Missing `reviewerNote` for actions that require it              |
| `403`  | Application does not belong to this agency                      |
| `404`  | Application or step not found                                   |
| `409`  | Step is not the current active step, or invalid status for action|

---

#### `PATCH /api/agency/applications/:id/reject`

Reject an entire application immediately, regardless of current step.

**Auth:** `requireAuth` + `requirePermission({ scholarshipApplication: ['update'] })` + `requireApprovedAgency`

**Request body:**

```json
{ "reason": "Application does not meet the eligibility requirements" }
```

**Business rules:**

- Application must be in `pending` or `in_review` status — cannot reject an already accepted or rejected application.
- Sets `applications.status = 'rejected'`, `rejection_reason`, `rejected_at_step = current_step_order`.
- Student notified: in-app + email with the rejection reason.

**Response `200`:**

```json
{
  "data": {
    "id": "clz...",
    "status": "rejected",
    "rejectionReason": "Application does not meet the eligibility requirements",
    "rejectedAtStep": 1
  },
  "message": "Application rejected"
}
```

**Errors:**

| Status | Condition                                     |
| ------ | --------------------------------------------- |
| `400`  | Missing reason                                |
| `403`  | Application does not belong to this agency    |
| `404`  | Not found                                     |
| `409`  | Application is already accepted or rejected   |

---

## Notification Triggers

| Event                           | Who is notified    | Channel          |
| ------------------------------- | ------------------ | ---------------- |
| Application submitted           | Agency             | In-app           |
| Step: `awaiting_document`       | Student            | In-app + email   |
| Step: `rejected`                | Student            | In-app + email   |
| Application: `rejected`         | Student            | In-app + email   |
| Application: `accepted`         | Student            | In-app + email   |
| Student uploads document        | Agency             | In-app           |

All notifications are queued via BullMQ `notification` queue — never sent inline. See [notifications.md](./notifications.md) for the full notification system.

---

## Module Location

```text
src/app/applications/
├── applications.route.ts
├── applications.controller.ts
├── applications.service.ts
└── applications.schema.ts

src/app/agency/
└── (agency.route.ts already covers /api/agency/applications/*)
```

`/api/applications` → student-facing, registered in `applications` module.
`/api/agency/applications` → agency-facing, registered in `agency` module alongside team/invite routes.
