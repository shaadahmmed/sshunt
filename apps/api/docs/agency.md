# Agency Onboarding, Management & Approval

## Overview

Agencies are organizations that post scholarships and manage student applications. An agency-admin signs up, completes agency onboarding, and waits for admin approval before the agency can do anything. Agency-moderators are invited by the agency-admin via email — they cannot self-register.

Agency multi-tenancy is handled by the **better-auth Organization plugin**. Every agency is a better-auth `organization`. The `agencies` table extends the org with platform-specific fields (approval status, description, documents, etc.).

---

## Flows

### Agency Signup & Onboarding

```text
1. Agency-admin signs up (email/password or Google)
2. Email verification (email/password path only)
3. Frontend checks GET /api/agency/onboarding/status
   → { completed: false } → redirect to /agency-onboarding
4. Agency-admin fills in agency details + uploads documents + logo
   POST /api/agency/onboarding/complete
5. Backend:
   a. Creates better-auth organization (name, slug)
   b. Sets agency-admin as org owner
   c. Creates agencies row (status: pending)
   d. Uploads logo → Cloudinary scholarship-hunt/agencies/
   e. Saves verification documents to agency_documents table
6. Agency status = pending — cannot post scholarships yet
7. Admin reviews → approves or rejects (see Admin Actions below)
8. Agency-admin is notified by email + in-app notification
```

### Moderator Invite Flow

```text
1. Agency-admin sends invite:
   POST /api/agency/invite  { email }
2. Backend calls better-auth org invitation internally
   → better-auth sends invitation email to the invitee
3. Invitee clicks link:
   - Has account → logs in → joined as org member (role: moderator)
   - No account → creates account → joined as org member (role: moderator)
4. Agency-admin is notified of acceptance (optional notification)
```

---

## API Routes

All agency routes require `requireAuth`. Agency-scoped routes additionally verify org membership via better-auth.

---

### Onboarding

#### `GET /api/agency/onboarding/status`

Check whether the current agency-admin has completed agency onboarding.

**Auth:** `requireAuth`

**Response `200`:**

```json
{
  "data": {
    "completed": false,
    "agency": null
  },
  "message": "Onboarding status fetched"
}
```

If completed:

```json
{
  "data": {
    "completed": true,
    "agency": {
      "id": "clz...",
      "name": "Global Scholars Foundation",
      "status": "pending",
      "description": "...",
      "websiteUrl": "https://...",
      "logoUrl": "https://..."
    }
  },
  "message": "Onboarding status fetched"
}
```

---

#### `POST /api/agency/onboarding/complete`

Submit the agency onboarding form. Creates the better-auth organization, the `agencies` row, and saves documents.

**Auth:** `requireAuth`

**Content-Type:** `multipart/form-data`

**Request fields:**

| Field             | Type     | Required | Notes                                              |
| ----------------- | -------- | -------- | -------------------------------------------------- |
| `name`            | string   | yes      | Agency name — becomes org name                     |
| `description`     | string   | no       | Short description of the agency                    |
| `websiteUrl`      | string   | no       | Must be a valid URL                                |
| `logo`            | file     | no       | Image — uploaded to `scholarship-hunt/agencies/`   |
| `documents`       | file[]   | yes      | One or more verification document files            |
| `documentTypes`   | string[] | yes      | Label per document e.g. `registration_certificate` |

> `documents` and `documentTypes` must have the same array length — each file maps to a type at the same index.

**Business rules:**

- If an `agencies` row already exists for this user's org → return `409`. Use `PUT /api/agency` to update.
- Agency `slug` is auto-generated from name (better-auth handles this).
- All document files uploaded to `scholarship-hunt/agencies/` on Cloudinary.
- Agency status is set to `pending` on creation — the agency-admin cannot post scholarships until admin approves.

**Response `201`:**

```json
{
  "data": {
    "id": "clz...",
    "orgId": "clz...",
    "name": "Global Scholars Foundation",
    "status": "pending",
    "description": "...",
    "websiteUrl": "https://...",
    "logoUrl": "https://..."
  },
  "message": "Agency onboarding completed. Awaiting admin approval."
}
```

**Errors:**

| Status | Condition                                     |
| ------ | --------------------------------------------- |
| `400`  | Validation failure or mismatched doc arrays   |
| `401`  | Not authenticated                             |
| `409`  | Agency already exists for this user           |

---

### Agency Management

#### `GET /api/agency`

Get the current user's agency profile. Available to both agency-admin and agency-moderator.

**Auth:** `requireAuth` + must be an org member

**Response `200`:**

```json
{
  "data": {
    "id": "clz...",
    "name": "Global Scholars Foundation",
    "status": "approved",
    "description": "...",
    "websiteUrl": "https://...",
    "logoUrl": "https://...",
    "approvedAt": "2025-06-01T10:00:00Z",
    "documents": [
      { "id": "clz...", "documentType": "registration_certificate", "cloudinaryUrl": "https://..." }
    ]
  },
  "message": "Agency fetched"
}
```

**Errors:**

| Status | Condition                          |
| ------ | ---------------------------------- |
| `401`  | Not authenticated                  |
| `403`  | Not a member of any agency         |
| `404`  | Agency record not found            |

---

#### `PUT /api/agency`

Update agency profile. Agency-admin only.

**Auth:** `requireAuth` + `requirePermission({ agency: ['update'] })`

**Content-Type:** `multipart/form-data`

**Request fields:** all optional — same fields as onboarding except `documents` and `documentTypes` (documents are managed separately).

| Field         | Type   | Notes                              |
| ------------- | ------ | ---------------------------------- |
| `description` | string | Updated description                |
| `websiteUrl`  | string | Updated URL                        |
| `logo`        | file   | Replaces existing logo on Cloudinary|

**Business rules:**

- Agency `name` is not updatable here — it is the org name managed by better-auth.
- If a new logo is uploaded, delete the old Cloudinary asset before uploading the new one.
- `status` is not updatable via this route — only admin can change it.

**Response `200`:**

```json
{
  "data": { ...updated agency fields },
  "message": "Agency updated"
}
```

---

### Team Management

#### `GET /api/agency/members`

List all members of the agency (org members). Agency-admin only.

**Auth:** `requireAuth` + `requirePermission({ team: ['invite'] })`

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "userId": "clz...",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "moderator",
      "joinedAt": "2025-06-01T10:00:00Z"
    }
  ],
  "message": "Members fetched"
}
```

---

#### `POST /api/agency/invite`

Invite a user to join the agency as a moderator. Sends an email invite via better-auth.

**Auth:** `requireAuth` + `requirePermission({ team: ['invite'] })`

**Request body:**

```json
{ "email": "jane@example.com" }
```

**Business rules:**

- Agency must be `approved` — pending or rejected agencies cannot invite moderators.
- If the email is already a member of this org → return `409`.
- The invite is sent via better-auth's org invitation system, which triggers the `sendInvitationEmail` hook → BullMQ `email` queue.

**Response `200`:**

```json
{
  "data": { "invitedEmail": "jane@example.com" },
  "message": "Invitation sent"
}
```

**Errors:**

| Status | Condition                                      |
| ------ | ---------------------------------------------- |
| `400`  | Invalid email                                  |
| `403`  | Agency not approved, or no invite permission   |
| `409`  | User is already a member                       |

---

#### `DELETE /api/agency/members/:memberId`

Remove a moderator from the agency. Agency-admin only.

**Auth:** `requireAuth` + `requirePermission({ team: ['remove'] })`

**Business rules:**

- Cannot remove self (the owner).
- Calls better-auth org member removal internally.

**Response `200`:**

```json
{
  "data": null,
  "message": "Member removed"
}
```

**Errors:**

| Status | Condition                              |
| ------ | -------------------------------------- |
| `400`  | Attempting to remove self              |
| `403`  | No permission                          |
| `404`  | Member not found in this org           |

---

## Admin Actions

> Admin role is planned but not yet built. These routes will live under `/api/admin/agencies` and require `requirePermission({ agency: ['verify'] })`.

#### `GET /api/admin/agencies`

List all agencies with optional status filter.

**Query params:** `?status=pending&page=1&limit=20`

**Response `200`:**

```json
{
  "data": [ ...agency objects ],
  "meta": { "total": 12, "page": 1, "limit": 20 },
  "message": "Agencies fetched"
}
```

---

#### `GET /api/admin/agencies/:id`

Get full agency details including documents.

---

#### `POST /api/admin/agencies/:id/approve`

Approve an agency. Sets `status = approved`, `approved_at = now()`.

**Business rules:**

- Agency must be in `pending` or `rejected` status.
- Triggers notification to agency-admin: email + in-app.

**Request body:** none

**Response `200`:**

```json
{
  "data": { "id": "clz...", "status": "approved", "approvedAt": "2025-06-01T10:00:00Z" },
  "message": "Agency approved"
}
```

---

#### `POST /api/admin/agencies/:id/reject`

Reject an agency with a reason.

**Request body:**

```json
{ "reason": "Incomplete documentation" }
```

**Business rules:**

- Sets `status = rejected`, stores `rejection_reason`.
- Triggers notification to agency-admin: email + in-app with the reason.

**Response `200`:**

```json
{
  "data": { "id": "clz...", "status": "rejected", "rejectionReason": "Incomplete documentation" },
  "message": "Agency rejected"
}
```

---

## Approval Gate Middleware

Routes that require an approved agency (e.g. creating scholarships) use a `requireApprovedAgency` middleware in addition to the RBAC permission check.

```ts
// src/middleware/agency.middleware.ts (to be created)
export async function requireApprovedAgency(req, res, next) {
  const member = await getOrgMemberForUser(req.user.id)
  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.orgId, member.organizationId),
  })
  if (!agency || agency.status !== 'approved') {
    return next(createHttpError.Forbidden('Agency is not approved'))
  }
  req.agency = agency
  next()
}
```

Usage:

```ts
router.post(
  '/scholarships',
  requireAuth,
  requirePermission({ scholarship: ['create'] }),
  requireApprovedAgency,
  controller.create,
)
```

---

## Module Location

```text
src/app/agency-onboarding/
├── agency-onboarding.route.ts
├── agency-onboarding.controller.ts
├── agency-onboarding.service.ts
└── agency-onboarding.schema.ts

src/app/agency/
├── agency.route.ts
├── agency.controller.ts
├── agency.service.ts
└── agency.schema.ts
```

`/api/agency/onboarding/*` → registered from `agency-onboarding` module.
`/api/agency/*` → registered from `agency` module.
