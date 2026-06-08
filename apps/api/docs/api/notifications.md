# Notifications API

In-app notification history and real-time delivery via Socket.io.

> Full documentation: [`docs/notifications.md`](../notifications.md)

---

## REST API

### `GET /api/notifications`

Fetch in-app notifications for the current user, newest first.

**Auth:** `requireAuth`

### Query Parameters

| Param    | Type   | Default | Notes |
| -------- | ------ | ------- | ----- |
| `unread` | bool   | —       | `true` — return unread only |
| `page`   | int    | `1`     | |
| `limit`  | int    | `20`    | Max `50` |

### Response `200`

```json
{
  "data": [
    {
      "id": "clz...",
      "type": "application.accepted",
      "title": "Application Accepted!",
      "body": "Your application for Global STEM Scholarship 2025 has been accepted.",
      "isRead": false,
      "metadata": { "applicationId": "clz...", "scholarshipId": "clz..." },
      "createdAt": "2026-01-01T10:00:00Z"
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 20 },
  "message": "Notifications fetched"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `401`  | Not authenticated |

---

### `GET /api/notifications/unread-count`

Get the count of unread notifications. Used to populate the notification bell badge.

**Auth:** `requireAuth`

### Response `200`

```json
{
  "data": { "count": 3 },
  "message": "Unread count fetched"
}
```

---

### `PATCH /api/notifications/:id/read`

Mark a single notification as read.

**Auth:** `requireAuth`

### Path Parameters

| Param | Type   | Description |
| ----- | ------ | ----------- |
| `id`  | string | Notification ID |

Notification must belong to the current user.

### Response `200`

```json
{
  "data": { "id": "clz...", "isRead": true },
  "message": "Notification marked as read"
}
```

### Errors

| Status | Reason |
| ------ | ------ |
| `403`  | Notification belongs to another user |
| `404`  | Notification not found |

---

### `PATCH /api/notifications/read-all`

Mark all unread notifications as read for the current user.

**Auth:** `requireAuth`

### Response `200`

```json
{
  "data": { "updated": 3 },
  "message": "All notifications marked as read"
}
```

---

## Socket.io — `/notifications` Namespace

### Connection

Connect to `/notifications` namespace. The better-auth session cookie is validated on connect.

On connect, the socket automatically joins the user's personal room: `notifications:{userId}`.

---

### Server → Client Events

| Event              | Payload | Description |
| ------------------ | ------- | ----------- |
| `notification:new` | notification object (see below) | New notification pushed in real time |

No client → server events on this namespace. All interaction goes through REST.

**Notification object shape:**

```json
{
  "id": "clz...",
  "type": "application.accepted",
  "title": "Application Accepted!",
  "body": "Your application for Global STEM Scholarship 2025 has been accepted.",
  "isRead": false,
  "metadata": { "applicationId": "clz...", "scholarshipId": "clz..." },
  "createdAt": "2026-01-01T10:00:00Z"
}
```

---

## Notification Types Reference

| `type` | Trigger | Recipient | Email | In-app |
| ------ | ------- | --------- | ----- | ------ |
| `agency.approved` | Admin approves agency | agency-admin | yes | yes |
| `agency.rejected` | Admin rejects agency | agency-admin | yes | yes |
| `application.submitted` | Student applies | Agency (admin + mods) | no | yes |
| `application.step.doc_requested` | Agency requests document | Student | yes | yes |
| `application.rejected` | Step or full app rejected | Student | yes | yes |
| `application.accepted` | All steps approved | Student | yes | yes |
| `application.step.doc_uploaded` | Student uploads requested doc | Agency | no | yes |
| `chat.new_message` | New message, recipient offline | Recipient | no | yes |
