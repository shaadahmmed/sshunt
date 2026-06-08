# Notifications

## Overview

Two parallel notification channels run simultaneously:

| Channel | What it does | Tech |
| ------- | ------------ | ---- |
| **Email** | Transactional email (application updates, welcome, etc.) | BullMQ `email` queue + Nodemailer templates |
| **In-app notification** | Persistent notifications stored in DB + live push | BullMQ `notification` queue + Socket.io `/notifications` namespace |

Both are **always triggered together** via `Promise.all`. Neither channel is a substitute for the other.

---

## Architecture Diagram

```text
Business event (e.g., application step approved)
  │
  ├─→ emailQueue.add('send-email', emailJobData)       → email worker → Nodemailer → recipient inbox
  │
  └─→ notificationQueue.add('create-notification', notifJobData)
                                                       → notification worker
                                                             ├─→ INSERT notifications row (DB)
                                                             └─→ socket.io /notifications emit to recipient
```

---

## End-to-End Flows

### Application Step Approved

```text
1. Agency calls PATCH /api/applications/:id/steps/:stepId  { status: "approved" }
2. application.service.ts:
   await Promise.all([
     emailQueue.add('send-email', { type: 'APPLICATION_STEP_APPROVED', ... }),
     notificationQueue.add('create-notification', { type: 'APPLICATION_STEP_APPROVED', ... }),
   ])
3. Email worker sends "Your application step was approved" email to student
4. Notification worker:
   a. Inserts notification row in DB
   b. Emits notification:new event to student's socket room
5. Frontend: notification badge increments, bell wiggles, toast appears
```

### Welcome Email on Signup

```text
1. POST /api/auth/sign-up triggers the better-auth emailVerification plugin
2. auth.ts sends to emailQueue directly (not via notificationQueue)
   emailQueue.add('send-email', { type: 'VERIFY_EMAIL', ... })
3. Email worker sends verification link to user's inbox
```

---

## API (Backend)

### Notification Trigger Reference

All triggers follow the same pattern: fire `emailQueue` + `notificationQueue` in `Promise.all`.

| Trigger | Email type | In-app type | Recipient |
| ------- | ---------- | ----------- | --------- |
| User signs up | `VERIFY_EMAIL` | — | student / agency |
| Password reset requested | `RESET_PASSWORD` | — | student / agency |
| Application submitted | `APPLICATION_SUBMITTED` | `APPLICATION_SUBMITTED` | agency |
| Application step approved | `APPLICATION_STEP_APPROVED` | `APPLICATION_STEP_APPROVED` | student |
| Application step rejected | `APPLICATION_STEP_REJECTED` | `APPLICATION_STEP_REJECTED` | student |
| Application fully rejected | `APPLICATION_REJECTED` | `APPLICATION_REJECTED` | student |
| Application fully accepted | `APPLICATION_ACCEPTED` | `APPLICATION_ACCEPTED` | student |
| Agency account approved | `AGENCY_APPROVED` | `AGENCY_APPROVED` | agency |
| Agency account rejected | `AGENCY_REJECTED` | `AGENCY_REJECTED` | agency |
| Moderator invited to agency | `MODERATOR_INVITE` | `MODERATOR_INVITE` | invited user |
| New scholarship published | `SCHOLARSHIP_PUBLISHED` | `SCHOLARSHIP_PUBLISHED` | subscribed students (batch) |

### Usage Pattern

```ts
await Promise.all([
  emailQueue.add('send-email', {
    type: 'APPLICATION_STEP_APPROVED',
    recipientEmail: student.email,
    recipientName: student.name,
    data: { applicationId, scholarshipTitle, stepName },
  }),
  notificationQueue.add('create-notification', {
    type: 'APPLICATION_STEP_APPROVED',
    recipientId: student.id,
    data: { applicationId, scholarshipTitle, stepName },
  }),
])
```

Never call `emailQueue.add` or `notificationQueue.add` sequentially — always `Promise.all` to avoid partial delivery.

### Email Queue

**Queue name:** `email`

**Job name:** `'send-email'`

**Job data shape:**

```ts
interface EmailJobData {
  type: EmailType
  recipientEmail: string
  recipientName: string | null
  data: Record<string, string>  // template-specific variables
}

type EmailType =
  | 'VERIFY_EMAIL'
  | 'RESET_PASSWORD'
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_STEP_APPROVED'
  | 'APPLICATION_STEP_REJECTED'
  | 'APPLICATION_REJECTED'
  | 'APPLICATION_ACCEPTED'
  | 'AGENCY_APPROVED'
  | 'AGENCY_REJECTED'
  | 'MODERATOR_INVITE'
  | 'SCHOLARSHIP_PUBLISHED'
```

**Email templates:**

| Type | Subject | Key `data` variables |
| ---- | ------- | -------------------- |
| `VERIFY_EMAIL` | "Verify your email" | `verificationUrl` |
| `RESET_PASSWORD` | "Reset your password" | `resetUrl` |
| `APPLICATION_SUBMITTED` | "New application received" | `applicantName`, `scholarshipTitle` |
| `APPLICATION_STEP_APPROVED` | "Your application step was approved" | `scholarshipTitle`, `stepName` |
| `APPLICATION_STEP_REJECTED` | "Update on your application step" | `scholarshipTitle`, `stepName`, `reason?` |
| `APPLICATION_REJECTED` | "Application decision" | `scholarshipTitle` |
| `APPLICATION_ACCEPTED` | "Congratulations!" | `scholarshipTitle` |
| `AGENCY_APPROVED` | "Your agency is approved" | `agencyName` |
| `AGENCY_REJECTED` | "Agency application update" | `agencyName`, `reason?` |
| `MODERATOR_INVITE` | "You've been invited" | `agencyName`, `inviteUrl` |
| `SCHOLARSHIP_PUBLISHED` | "New scholarship: {title}" | `scholarshipTitle`, `scholarshipUrl` |

### Notification Queue

**Queue name:** `notification`

**Job name:** `'create-notification'`

**Job data shape:**

```ts
interface NotificationJobData {
  type: NotificationType
  recipientId: string
  data: Record<string, string>  // stored as JSONB in notifications.data
}
```

**Notification worker:**

```ts
notificationWorker.process('create-notification', async (job) => {
  const { type, recipientId, data } = job.data
  const notification = await db
    .insert(notifications)
    .values({ type, recipientId, data, isRead: false })
    .returning()
  
  // Emit to recipient's socket room if they are online
  io.of('/notifications').to(`user:${recipientId}`).emit('notification:new', notification[0])
})
```

### Socket.io — `/notifications` Namespace

#### Connection & Auth

```ts
notificationsNamespace.use(async (socket, next) => {
  const session = await auth.api.getSession({ headers: socket.request.headers })
  if (!session) return next(new Error('Unauthorized'))
  socket.data.user = session.user
  next()
})
```

#### Rooms

On connect: `socket.join(`user:${socket.data.user.id}`)` — each user is in their own private room.

#### Events Reference

**Server → Client:**

| Event | Payload | Description |
| ----- | ------- | ----------- |
| `notification:new` | Full `Notification` object | New notification was created for this user |

No client → server events — clients do not emit to the notifications namespace. All read/delete operations go through REST.

### REST Routes

#### `GET /api/notifications`

Paginated notification list for the current user.

**Auth:** `requireAuth`

**Query params:**

| Param | Type | Default |
| ----- | ---- | ------- |
| `page` | number | 1 |
| `limit` | number | 20 (max 50) |
| `isRead` | boolean | — (all) |

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "type": "APPLICATION_STEP_APPROVED",
      "data": { "scholarshipTitle": "Global STEM Scholarship", "stepName": "Document Review" },
      "isRead": false,
      "createdAt": "2025-06-01T10:00:00Z"
    }
  ],
  "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 }
}
```

---

#### `GET /api/notifications/unread-count`

Returns the count of unread notifications.

**Auth:** `requireAuth`

**Response `200`:** `{ "data": { "count": 7 } }`

Used by `NotificationBell` to populate the badge without loading full notification list.

---

#### `PATCH /api/notifications/:id/read`

Mark a single notification as read.

**Auth:** `requireAuth`

**Business rules:** Must own the notification (`403` otherwise). Idempotent — already-read notifications return `200` without error.

**Response `200`:** Updated notification object.

---

#### `PATCH /api/notifications/read-all`

Mark all of the current user's notifications as read.

**Auth:** `requireAuth`

**Response `200`:** `{ "message": "All notifications marked as read" }`

---

### Module Location

```text
src/app/notifications/
├── notification.route.ts
├── notification.controller.ts
├── notification.service.ts
└── notification.schema.ts

src/queues/
├── email.queue.ts           ← BullMQ Queue instance
├── email.worker.ts          ← processes 'send-email' jobs
├── notification.queue.ts    ← BullMQ Queue instance
└── notification.worker.ts   ← processes 'create-notification' jobs

src/sockets/
├── notifications.namespace.ts   ← Socket.io /notifications namespace
└── socket.ts                    ← Server init + namespace registration
```

---

## Web (Frontend)

### TypeScript Types

```ts
// Discriminated union — use `type` to determine which metadata fields are present
type NotificationType =
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_STEP_APPROVED'
  | 'APPLICATION_STEP_REJECTED'
  | 'APPLICATION_REJECTED'
  | 'APPLICATION_ACCEPTED'
  | 'AGENCY_APPROVED'
  | 'AGENCY_REJECTED'
  | 'MODERATOR_INVITE'
  | 'SCHOLARSHIP_PUBLISHED'

// Metadata shapes per type
interface ApplicationMetadata { applicationId: string; scholarshipTitle: string; stepName?: string }
interface AgencyMetadata { agencyName: string; reason?: string }
interface ScholarshipMetadata { scholarshipTitle: string; scholarshipId: string }
interface ModeratorMetadata { agencyName: string; agencyId: string }

interface Notification {
  id: string
  type: NotificationType
  data: ApplicationMetadata | AgencyMetadata | ScholarshipMetadata | ModeratorMetadata
  isRead: boolean
  createdAt: string
}

interface PaginatedNotifications {
  data: Notification[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}
```

### `queries/notification.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (params?: { page?: number; limit?: number; isRead?: boolean }) =>
    [...notificationKeys.all, "list", params] as const,
  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
}

export const notificationApi = {
  getAll: (params?: { page?: number; limit?: number; isRead?: boolean }): Promise<PaginatedNotifications> =>
    axios.get(`${base}/api/notifications`, { params, withCredentials: true }).then(r => r.data),

  getUnreadCount: (): Promise<{ count: number }> =>
    axios.get(`${base}/api/notifications/unread-count`, { withCredentials: true }).then(r => r.data.data),

  markRead: (id: string): Promise<Notification> =>
    axios.patch(`${base}/api/notifications/${id}/read`, {}, { withCredentials: true }).then(r => r.data),

  markAllRead: (): Promise<void> =>
    axios.patch(`${base}/api/notifications/read-all`, {}, { withCredentials: true }).then(r => r.data),
}

export const notificationQueries = {
  list: (params?: { page?: number; limit?: number; isRead?: boolean }) =>
    queryOptions({
      queryKey: notificationKeys.list(params),
      queryFn: () => notificationApi.getAll(params),
    }),
  unreadCount: () =>
    queryOptions({
      queryKey: notificationKeys.unreadCount(),
      queryFn: () => notificationApi.getUnreadCount(),
      refetchInterval: 60_000,  // fallback polling while real-time is primary
    }),
}
```

### `NotificationBell` Component

Lives in the top navbar. Shows a badge with unread count; clicking opens the notification panel.

```tsx
export function NotificationBell() {
  const { data: unread } = useSuspenseQuery(notificationQueries.unreadCount())
  const [open, setOpen] = useState(false)
  const controls = useAnimationControls()

  // Wiggle bell when a new notification arrives via Socket.io
  const triggerWiggle = useCallback(async () => {
    await controls.start({
      rotate: [0, -15, 15, -15, 15, -10, 10, 0],
      transition: { duration: 0.5, ease: "easeInOut" },
    })
  }, [controls])

  return (
    <>
      <button onClick={() => setOpen(true)} className="relative">
        <motion.div animate={controls}>
          <BellIcon className="size-5" />
        </motion.div>
        <AnimatePresence>
          {unread.count > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 28 }}
              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center
                         rounded-full bg-red-500 text-[10px] font-bold text-white">
              {unread.count > 99 ? "99+" : unread.count}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <NotificationPanel open={open} onClose={() => setOpen(false)} onWiggle={triggerWiggle} />
    </>
  )
}
```

### `NotificationPanel` Component

Slide-in panel from the right (or dropdown on desktop). Shows paginated notifications.

**Layout:**

```text
┌──────────────────────────────────┐
│  Notifications    [Mark all read]│
│  ──────────────────────────────  │
│  [icon]  Your step was approved  │
│          Global STEM — 2h ago    │ ← unread (highlighted bg)
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  [icon]  New scholarship posted  │
│          STEM Award — 1d ago     │ ← read (normal bg)
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│  [Load more ↓]                   │
└──────────────────────────────────┘
```

**Empty state:** "You're all caught up!" with a checkmark illustration.

### `NotificationItem` Component

Each notification row. Clicking marks it read and navigates to the relevant page.

```tsx
export function NotificationItem({ notification }: { notification: Notification }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const markReadMutation = useMutation({
    mutationFn: () => notificationApi.markRead(notification.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all })
    },
  })

  const handleClick = async () => {
    if (!notification.isRead) await markReadMutation.mutateAsync()
    navigate({ to: getNotificationHref(notification) })
  }

  return (
    <motion.div
      layout
      className={cn(
        "flex items-start gap-3 rounded-md p-3 cursor-pointer hover:bg-muted/60",
        !notification.isRead && "bg-accent/30",
      )}
      onClick={handleClick}>
      <NotificationIcon type={notification.type} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{getNotificationTitle(notification)}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(notification.createdAt)}</p>
      </div>
      {!notification.isRead && (
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
      )}
    </motion.div>
  )
}
```

### `NotificationIcon` — Type to Icon Map

```tsx
function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "APPLICATION_SUBMITTED":      return <ClipboardIcon className="size-4 text-blue-500" />
    case "APPLICATION_STEP_APPROVED":  return <CheckCircleIcon className="size-4 text-emerald-500" />
    case "APPLICATION_STEP_REJECTED":  return <XCircleIcon className="size-4 text-red-500" />
    case "APPLICATION_REJECTED":       return <XCircleIcon className="size-4 text-red-600" />
    case "APPLICATION_ACCEPTED":       return <TrophyIcon className="size-4 text-yellow-500" />
    case "AGENCY_APPROVED":            return <BuildingIcon className="size-4 text-emerald-500" />
    case "AGENCY_REJECTED":            return <BuildingIcon className="size-4 text-red-500" />
    case "MODERATOR_INVITE":           return <UserPlusIcon className="size-4 text-purple-500" />
    case "SCHOLARSHIP_PUBLISHED":      return <StarIcon className="size-4 text-amber-500" />
  }
}
```

### `getNotificationHref` — Type to Route Map

```tsx
function getNotificationHref(notification: Notification): string {
  const d = notification.data
  switch (notification.type) {
    case "APPLICATION_SUBMITTED":
    case "APPLICATION_STEP_APPROVED":
    case "APPLICATION_STEP_REJECTED":
    case "APPLICATION_REJECTED":
    case "APPLICATION_ACCEPTED":
      return `/applications/${(d as ApplicationMetadata).applicationId}`
    case "AGENCY_APPROVED":
    case "AGENCY_REJECTED":
      return `/agency/profile`
    case "MODERATOR_INVITE":
      return `/agency/${(d as ModeratorMetadata).agencyId}`
    case "SCHOLARSHIP_PUBLISHED":
      return `/scholarships/${(d as ScholarshipMetadata).scholarshipId}`
  }
}
```

### Real-time Strategy

#### Connection

```ts
import { io } from "socket.io-client"
import { env } from "#/env"

const notificationsSocket = io(`${env.VITE_APP_BASE_URL}/notifications`, {
  withCredentials: true,
  autoConnect: false,
})
```

Connect when the app shell mounts (authenticated layout). Disconnect on logout.

#### Receiving Notifications

```tsx
notificationsSocket.on("notification:new", (notification: Notification) => {
  // 1. Update unread count
  queryClient.setQueryData(
    notificationKeys.unreadCount(),
    (old: { count: number } | undefined) => ({ count: (old?.count ?? 0) + 1 }),
  )

  // 2. Prepend to notification list cache
  queryClient.setQueryData(
    notificationKeys.list(),
    (old: PaginatedNotifications | undefined) => {
      if (!old) return old
      return { ...old, data: [notification, ...old.data] }
    },
  )

  // 3. Trigger bell wiggle (passed as callback from NotificationBell)
  onWiggle()

  // 4. Show toast if warranted (see below)
  if (shouldShowToast(notification)) {
    toast(getNotificationTitle(notification), {
      description: getNotificationHref(notification),
      action: { label: "View", onClick: () => navigate({ to: getNotificationHref(notification) }) },
    })
  }
})
```

**Toast detection logic — `shouldShowToast`:**

```tsx
function shouldShowToast(n: Notification): boolean {
  // Don't toast for informational-only events; do toast for actionable ones
  return [
    "APPLICATION_STEP_APPROVED",
    "APPLICATION_STEP_REJECTED",
    "APPLICATION_REJECTED",
    "APPLICATION_ACCEPTED",
    "AGENCY_APPROVED",
    "AGENCY_REJECTED",
    "MODERATOR_INVITE",
  ].includes(n.type)
}
```

`APPLICATION_SUBMITTED` is received by the agency — they don't need a disruptive toast. `SCHOLARSHIP_PUBLISHED` is a broadcast event — toast would be too noisy if many scholarships are posted in a batch.

### Animation Plan

#### Bell badge — spring pop in/out

```tsx
// Already shown in NotificationBell above
initial={{ scale: 0 }}
animate={{ scale: 1 }}
exit={{ scale: 0 }}
transition={{ type: "spring", stiffness: 500, damping: 28 }}
```

#### Bell wiggle — useAnimationControls

```tsx
// Triggered on notification:new event
await controls.start({
  rotate: [0, -15, 15, -15, 15, -10, 10, 0],
  transition: { duration: 0.5, ease: "easeInOut" },
})
```

#### Panel entrance — slide in from top-right

```tsx
<AnimatePresence>
  {open && (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="absolute right-0 top-full mt-2 w-96 rounded-xl border bg-background shadow-xl">
      {/* panel content */}
    </motion.div>
  )}
</AnimatePresence>
```

#### Notification list — stagger entrance

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, x: 12 }, show: { opacity: 1, x: 0, transition: { duration: 0.22 } } }

<motion.div variants={container} initial="hidden" animate="show">
  {notifications.map((n) => (
    <motion.div key={n.id} variants={item}><NotificationItem notification={n} /></motion.div>
  ))}
</motion.div>
```

#### New notification arriving live — slide in from top

```tsx
<AnimatePresence initial={false}>
  {[newestNotification].map((n) => (
    <motion.div key={n.id}
      initial={{ opacity: 0, height: 0, y: -10 }}
      animate={{ opacity: 1, height: "auto", y: 0 }}
      transition={{ duration: 0.28 }}>
      <NotificationItem notification={n} />
    </motion.div>
  ))}
</AnimatePresence>
```

#### Read cross-fade — bg color transition when marked read

```tsx
// Use Tailwind transition on the className
className={cn(
  "transition-colors duration-300",
  notification.isRead ? "bg-transparent" : "bg-accent/30"
)}
// Or with Motion:
<motion.div animate={{ backgroundColor: notification.isRead ? "transparent" : "var(--accent)" }}
  transition={{ duration: 0.3 }} />
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Query / Body | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `GET /api/notifications` | GET | requireAuth | `page, limit, isRead` | Paginated notification list |
| `GET /api/notifications/unread-count` | GET | requireAuth | — | Unread notification count |
| `PATCH /api/notifications/:id/read` | PATCH | requireAuth | — | Mark one notification as read |
| `PATCH /api/notifications/read-all` | PATCH | requireAuth | — | Mark all notifications as read |

Socket.io namespace: `/notifications`. Server → Client only. No client-emitted events.

---

## Known Backend Gaps

1. **No delete endpoint.** `DELETE /api/notifications/:id` does not exist. The UI cannot offer a "dismiss" action that removes a notification from the DB.

2. **No `SCHOLARSHIP_PUBLISHED` fan-out implementation.** The trigger table lists this type, but the service code for finding all subscribed/matching students and enqueuing individual jobs per student is not yet written. The frontend type is defined; the backend event never fires today.

3. **No notification preferences.** All notification types are always on. Users cannot opt out of specific event types (e.g., muting scholarship broadcasts).

4. **`meta.total` counts all notifications (read + unread).** `isRead` query param filtering is not yet implemented server-side. Requesting `isRead=false` may return all notifications instead.
