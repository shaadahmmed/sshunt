# Agency Management API

Base path: `/api/agency`

Admin-only endpoints for reviewing and activating agencies. Approving or rejecting an agency fires both an in-app notification and an email to the agency owner.

**Auth (all routes):** `requireAuth`

> Agency onboarding: [`docs/api/agency-onboarding.md`](./agency-onboarding.md)
> Team management: [`docs/api/team.md`](./team.md)
> Full flow documentation: [`docs/agency.md`](../agency.md)

---

## `GET /api/agency/pending`

List agencies awaiting approval, ordered by submission date (newest first).

**Permission:** `agency: ['verify']` — platform `admin` only

### Query Parameters

| Param   | Type | Default | Description                  |
| ------- | ---- | ------- | ---------------------------- |
| `page`  | int  | `1`     | Page number                  |
| `limit` | int  | `20`    | Results per page (max `100`) |

### Response `200`

```json
{
  "data": [
    {
      "id": "agency-cuid",
      "orgId": "org-cuid",
      "orgName": "Global Scholars Agency",
      "orgSlug": "global-scholars-agency-abc123",
      "description": "A full-service scholarship consultancy.",
      "phone": "+8801712345678",
      "agencyType": "consultancy",
      "status": "pending",
      "createdAt": "2026-06-05T00:00:00.000Z",
      "ownerId": "user-cuid",
      "ownerName": "Sarah Ahmed",
      "ownerEmail": "sarah@globalscholars.com"
    }
  ],
  "meta": { "total": 42, "page": 1, "limit": 20 },
  "message": "Pending agencies retrieved"
}
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |
| `403`  | Not an admin      |

---

## `GET /api/agency/:id`

Return full details for a single agency.

**Permission:** `agency: ['read']`

### Path Parameters

| Param | Type   | Description      |
| ----- | ------ | ---------------- |
| `id`  | string | Agency ID (cuid) |

### Response `200`

```json
{
  "data": {
    "id": "agency-cuid",
    "orgId": "org-cuid",
    "orgName": "Global Scholars Agency",
    "orgSlug": "global-scholars-agency-abc123",
    "description": "A full-service scholarship consultancy.",
    "websiteUrl": "https://globalscholars.com",
    "logoUrl": null,
    "phone": "+8801712345678",
    "address": "123 Education Lane, Dhaka",
    "registrationNumber": "REG-2024-001",
    "contactPersonName": "Sarah Ahmed",
    "contactPersonPosition": "Director",
    "agencyType": "consultancy",
    "foundedYear": 2015,
    "bio": "We have helped over 5,000 students.",
    "licenseNumber": "LIC-BD-2024-009",
    "status": "pending",
    "rejectionReason": null,
    "approvedAt": null,
    "createdAt": "2026-06-05T00:00:00.000Z",
    "ownerId": "user-cuid",
    "ownerName": "Sarah Ahmed",
    "ownerEmail": "sarah@globalscholars.com"
  },
  "message": "Agency retrieved"
}
```

### Errors

| Status | Reason            |
| ------ | ----------------- |
| `401`  | Not authenticated |
| `403`  | Not authorized    |
| `404`  | Agency not found  |

---

## `POST /api/agency/:id/approve`

Approve a pending agency. Sets `status = "approved"` and `approvedAt = now()`.
Fires an in-app notification and approval email to the agency owner.

**Permission:** `agency: ['verify']` — platform `admin` only

### Path Parameters

| Param | Type   | Description      |
| ----- | ------ | ---------------- |
| `id`  | string | Agency ID (cuid) |

No request body.

### Response `200`

Updated agency object (same shape as [Get Agency](#get-apiagencyid)).

```json
{
  "data": { "status": "approved", "approvedAt": "2026-06-05T00:00:00.000Z", "..." : "..." },
  "message": "Agency approved"
}
```

### Errors

| Status | Reason                |
| ------ | --------------------- |
| `400`  | Agency is not pending |
| `401`  | Not authenticated     |
| `403`  | Not an admin          |
| `404`  | Agency not found      |

---

## `POST /api/agency/:id/reject`

Reject a pending agency with a required reason. Sets `status = "rejected"` and
`rejectionReason`. Fires an in-app notification and rejection email to the agency owner.

**Permission:** `agency: ['verify']` — platform `admin` only

### Path Parameters

| Param | Type   | Description      |
| ----- | ------ | ---------------- |
| `id`  | string | Agency ID (cuid) |

### Request Body

```json
{ "reason": "Submitted registration documents are expired." }
```

### Response `200`

Updated agency object (same shape as [Get Agency](#get-apiagencyid)).

```json
{
  "data": { "status": "rejected", "rejectionReason": "...", "...": "..." },
  "message": "Agency rejected"
}
```

### Errors

| Status | Reason                |
| ------ | --------------------- |
| `400`  | Validation failed     |
| `400`  | Agency is not pending |
| `401`  | Not authenticated     |
| `403`  | Not an admin          |
| `404`  | Agency not found      |
