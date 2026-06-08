# Notifications

## Overview

Every significant platform event fires notifications through two independent channels:

| Channel  | Delivery              | Persistence       | Worker       |
| -------- | --------------------- | ----------------- | ------------ |
| Email    | Nodemailer + React Email | None (fire and forget) | `email` queue |
| In-app   | Socket.io `/notifications` + DB | `notifications` table | `notification` queue |

Both channels are always queued via BullMQ — nothing is sent inline in the HTTP request lifecycle.

---

## Architecture

```text
Any service fires a notification trigger
         │
         ├──► emailQueue.add(...)          ──► EmailWorker ──► Nodemailer
         │
         └──► notificationQueue.add(...)   ──► NotificationWorker
                                                 │
                                                 ├──► DB INSERT notifications row
                                                 └──► Socket.io emit to user room
```

Better-auth manages its own email hooks (verification, password reset, org invite) and routes them through `emailQueue` directly — those emails do not go through `notificationQueue` and do not produce DB notification rows.

---

## Trigger Reference

Every event that produces a notification:

| Event                              | Recipient        | Email | In-app | `type` key                      |
| ---------------------------------- | ---------------- | ----- | ------ | ------------------------------- |
| Email verification                 | User             | yes   | no     | *(better-auth internal)*        |
| Password reset                     | User             | yes   | no     | *(better-auth internal)*        |
| Agency moderator invite            | Invitee          | yes   | no     | *(better-auth internal)*        |
| Agency approved                    | agency-admin     | yes   | yes    | `agency.approved`               |
| Agency rejected                    | agency-admin     | yes   | yes    | `agency.rejected`               |
| Application submitted              | Agency (admin + mods) | no | yes  | `application.submitted`         |
| Step: `awaiting_document`          | Student          | yes   | yes    | `application.step.doc_requested`|
| Step: `rejected` (and app rejected)| Student          | yes   | yes    | `application.rejected`          |
| Application accepted               | Student          | yes   | yes    | `application.accepted`          |
| Student uploads requested document | Agency           | no    | yes    | `application.step.doc_uploaded` |
| New chat message (recipient offline)| Recipient       | no    | yes    | `chat.new_message`              |

> "Agency" means the agency-admin and all agency-moderators are notified — add all their `userId` values when queuing.

---

## BullMQ Queues

### `email` Queue

**Job data shape:**

```ts
interface EmailJobData {
  to: string           // recipient email address
  template: string     // template name — matches a file in src/workers/email/templates/
  data: Record<string, unknown>  // template variables
}
```

**Templates:**

| `template` value               | Used for                                    |
| ------------------------------ | ------------------------------------------- |
| `verify-email`                 | better-auth email verification              |
| `reset-password`               | better-auth password reset                  |
| `org-invite`                   | better-auth moderator invite                |
| `agency-approved`              | Agency approval notification                |
| `agency-rejected`              | Agency rejection notification               |
| `application-step-doc-request` | Agency requests a document from student     |
| `application-rejected`         | Application rejected notification           |
| `application-accepted`         | Application accepted notification           |

Templates live in `src/workers/email/templates/` as React Email components.

**Email worker sketch:**

```ts
// src/workers/email/email.worker.ts
emailWorker.process(async (job) => {
  const { to, template, data } = job.data
  const html = await renderAsync(templates[template](data))
  await transporter.sendMail({ to, subject: data.subject, html })
})
```

---

### `notification` Queue

**Job data shape:**

```ts
interface NotificationJobData {
  userId: string
  type: string           // e.g. 'application.accepted'
  title: string          // short heading shown in notification bell
  body: string           // full description
  metadata?: Record<string, unknown>  // extra context (e.g. scholarshipId, applicationId)
}
```

**Notification worker:**

```ts
// src/workers/notification/notification.worker.ts
notificationWorker.process(async (job) => {
  const { userId, type, title, body, metadata } = job.data

  // 1. Persist to DB
  const [notification] = await db.insert(notifications).values({
    id: createId(),
    userId,
    type,
    title,
    body,
    metadata,
  }).returning()

  // 2. Push to connected client if online
  notificationsNamespace
    .to(`notifications:${userId}`)
    .emit('notification:new', notification)
})
```

If the user is offline the DB row is still created — they receive it when they next call `GET /api/notifications`.

---

## Socket.io — `/notifications` Namespace

### Connection & Auth

Same session validation pattern as `/chat`:

```ts
notificationsNamespace.use(async (socket, next) => {
  const session = await auth.api.getSession({ headers: socket.request.headers })
  if (!session) return next(new Error('Unauthorized'))
  socket.data.user = session.user
  next()
})
```

### Rooms

On connect, the socket joins the user's personal room:

```ts
socket.on('connect', () => {
  socket.join(`notifications:${socket.data.user.id}`)
})
```

### Events

#### Server → Client

| Event               | Payload               | Description                               |
| ------------------- | --------------------- | ----------------------------------------- |
| `notification:new`  | notification object   | New notification pushed in real time      |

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
  "createdAt": "2025-06-01T10:00:00Z"
}
```

---

## REST API Routes

### `GET /api/notifications`

Fetch in-app notifications for the current user, newest first.

**Auth:** `requireAuth`

**Query params:**

| Param    | Type   | Notes                         |
| -------- | ------ | ----------------------------- |
| `unread` | bool   | `true` — return unread only   |
| `page`   | int    | Default `1`                   |
| `limit`  | int    | Default `20`, max `50`        |

**Response `200`:**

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
      "createdAt": "2025-06-01T10:00:00Z"
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 20 },
  "message": "Notifications fetched"
}
```

---

### `GET /api/notifications/unread-count`

Get the count of unread notifications. Used to populate the notification bell badge.

**Auth:** `requireAuth`

**Response `200`:**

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

**Business rules:**

- Notification must belong to the current user — return `403` otherwise.

**Response `200`:**

```json
{
  "data": { "id": "clz...", "isRead": true },
  "message": "Notification marked as read"
}
```

**Errors:**

| Status | Condition                                    |
| ------ | -------------------------------------------- |
| `403`  | Notification belongs to another user         |
| `404`  | Notification not found                       |

---

### `PATCH /api/notifications/read-all`

Mark all unread notifications as read for the current user.

**Auth:** `requireAuth`

**Response `200`:**

```json
{
  "data": { "updated": 3 },
  "message": "All notifications marked as read"
}
```

---

## Firing Notifications — Usage Pattern

Services queue both channels in a single helper call. Example from the application service:

```ts
// When application is accepted
await Promise.all([
  emailQueue.add('application-accepted', {
    to: student.email,
    template: 'application-accepted',
    data: { subject: 'Your application was accepted!', studentName: student.name, scholarshipTitle },
  }),
  notificationQueue.add('application-accepted', {
    userId: student.id,
    type: 'application.accepted',
    title: 'Application Accepted!',
    body: `Your application for ${scholarshipTitle} has been accepted.`,
    metadata: { applicationId, scholarshipId },
  }),
])
```

Both jobs are added to their queues simultaneously. If one fails, BullMQ retries it independently — a failed email does not block the in-app notification and vice versa.

---

## Module Location

```text
src/app/notifications/
├── notifications.route.ts
├── notifications.controller.ts
├── notifications.service.ts
└── notifications.schema.ts

src/workers/
├── email/
│   ├── email.queue.ts
│   ├── email.worker.ts
│   └── templates/
│       ├── verify-email.tsx
│       ├── reset-password.tsx
│       ├── org-invite.tsx
│       ├── agency-approved.tsx
│       ├── agency-rejected.tsx
│       ├── application-step-doc-request.tsx
│       ├── application-rejected.tsx
│       └── application-accepted.tsx
└── notification/
    ├── notification.queue.ts
    └── notification.worker.ts

src/sockets/
└── notifications.namespace.ts
```

`/api/notifications` → registered in `notifications` module.
Socket.io `/notifications` namespace → `src/sockets/notifications.namespace.ts`.
