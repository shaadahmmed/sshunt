# Team Management API

Base path: `/api/team`

Endpoints for agency-admins to manage their team — invite moderators, list and revoke
pending invitations, and list or remove current members.

**Auth (all routes):** `requireAuth`

---

## `POST /api/team/invite`

Send a moderator invitation by email. An invitation email with an acceptance link is
sent via the `emailQueue`. Invitations expire in 7 days.

The invitee accepts via `POST /api/auth/organization/accept-invitation`.

**Permission:** `team: ['invite']` — `agency-admin` or platform `admin`

### Request Body

```json
{
  "email": "moderator@example.com",
  "role": "agency-moderator"
}
```

`role` is locked to `"agency-moderator"` — no other value is accepted.

### Response `201`

```json
{
  "data": {
    "id": "uuid",
    "organizationId": "org-cuid",
    "email": "moderator@example.com",
    "role": "agency-moderator",
    "status": "pending",
    "inviterId": "user-cuid",
    "expiresAt": "2026-06-12T00:00:00.000Z"
  },
  "message": "Invitation sent"
}
```

### Errors

| Status | Reason                                        |
| ------ | --------------------------------------------- |
| `400`  | Validation failed                             |
| `401`  | Not authenticated                             |
| `403`  | No agency membership or insufficient permission |
| `409`  | Pending invitation already exists for email   |

---

## `GET /api/team/invitations`

List all pending invitations for the caller's agency.

**Permission:** `team: ['invite']`

### Response `200`

```json
{
  "data": [
    {
      "id": "uuid",
      "organizationId": "org-cuid",
      "email": "moderator@example.com",
      "role": "agency-moderator",
      "status": "pending",
      "inviterId": "user-cuid",
      "expiresAt": "2026-06-12T00:00:00.000Z"
    }
  ],
  "message": "Invitations retrieved"
}
```

### Errors

| Status | Reason                    |
| ------ | ------------------------- |
| `401`  | Not authenticated         |
| `403`  | No agency membership      |

---

## `DELETE /api/team/invitations/:id`

Cancel a pending invitation before it is accepted.

**Permission:** `team: ['invite']`

### Path Parameters

| Param | Type   | Description          |
| ----- | ------ | -------------------- |
| `id`  | string | Invitation ID (uuid) |

### Response `200`

```json
{ "data": null, "message": "Invitation revoked" }
```

### Errors

| Status | Reason                       |
| ------ | ---------------------------- |
| `401`  | Not authenticated            |
| `403`  | Not authorized to revoke     |
| `404`  | Invitation not found         |

---

## `GET /api/team/members`

List all current members of the caller's agency org.

**Permission:** `team: ['invite']`

### Response `200`

```json
{
  "data": [
    {
      "memberId": "member-cuid",
      "role": "owner",
      "joinedAt": "2026-06-01T00:00:00.000Z",
      "userId": "user-cuid",
      "name": "Sarah Ahmed",
      "email": "sarah@globalscholars.com"
    },
    {
      "memberId": "member-cuid-2",
      "role": "agency-moderator",
      "joinedAt": "2026-06-05T00:00:00.000Z",
      "userId": "user-cuid-2",
      "name": "John Smith",
      "email": "john@globalscholars.com"
    }
  ],
  "message": "Members retrieved"
}
```

### Errors

| Status | Reason               |
| ------ | -------------------- |
| `401`  | Not authenticated    |
| `403`  | No agency membership |

---

## `DELETE /api/team/members/:id`

Remove a member from the agency org. The org owner cannot be removed.

**Permission:** `team: ['remove']` — `agency-admin` or platform `admin`

### Path Parameters

| Param | Type   | Description                              |
| ----- | ------ | ---------------------------------------- |
| `id`  | string | Member ID — the `memberId` from the list |

### Response `200`

```json
{ "data": null, "message": "Member removed" }
```

### Errors

| Status | Reason                        |
| ------ | ----------------------------- |
| `400`  | Cannot remove the org owner   |
| `401`  | Not authenticated             |
| `403`  | Not authorized to remove      |
| `404`  | Member not found              |
