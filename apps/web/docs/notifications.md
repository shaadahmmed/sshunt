# Notifications

In-app notification panel and toast alerts. Notifications are created server-side (via BullMQ notification queue) when key events happen — application status changes, new chat messages, scholarship deadlines. The frontend polls for updates and surfaces them via a bell-icon popover and sonner toasts.

There is no dedicated `/notifications` route. Notifications live entirely in the `<NotificationBell />` component rendered in both the student topnav and the agency sidebar header.

---

## TypeScript Types

Derived from the `notifications` DB schema and the planned notification type vocabulary:

```ts
// Notification types currently fired by backend producers
type NotificationType =
  | "application_accepted"
  | "application_rejected"
  | "document_requested"
  | "document_submitted"
  | "agency_approved"
  | "agency_rejected"
  | string  // open for future types

// Discriminated metadata shapes per type
interface ApplicationAcceptedMetadata {
  applicationId: string
  scholarshipTitle: string
}

interface ApplicationRejectedMetadata {
  applicationId: string
  reason: string
}

interface DocumentRequestedMetadata {
  applicationId: string
  stepId: string
  note: string
}

interface DocumentSubmittedMetadata {
  applicationId: string
  stepId: string
  documentLabel: string
}

interface AgencyStatusMetadata {
  agencyId: string
  orgName: string
  reason?: string  // present on agency_rejected only
}

interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  isRead: boolean
  metadata: Record<string, unknown> | null
  createdAt: string
}

interface NotificationFilters {
  page?: number
  limit?: number
  isRead?: boolean
}

interface PaginatedNotifications {
  data: Notification[]
  meta: { total: number; page: number; limit: number; totalPages: number; unreadCount: number }
}
```

`unreadCount` is embedded in the list response meta so one request serves both the panel list and the badge count. If the backend provides a separate `GET /api/notifications/unread-count` endpoint, use it for the badge-only refresh.

---

## `queries/notification.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type { Notification, NotificationFilters, PaginatedNotifications } from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const notificationKeys = {
  all: ["notifications"] as const,
  list: (filters?: NotificationFilters) =>
    [...notificationKeys.all, "list", filters] as const,
  unreadCount: () => [...notificationKeys.all, "unreadCount"] as const,
}

export const notificationApi = {
  getAll: (filters?: NotificationFilters): Promise<PaginatedNotifications> =>
    axios
      .get(`${base}/api/notifications`, { params: filters, withCredentials: true })
      .then((r) => r.data),

  markRead: (id: string): Promise<void> =>
    axios
      .patch(`${base}/api/notifications/${id}/read`, {}, { withCredentials: true })
      .then((r) => r.data),

  markAllRead: (): Promise<void> =>
    axios
      .patch(`${base}/api/notifications/read-all`, {}, { withCredentials: true })
      .then((r) => r.data),

  delete: (id: string): Promise<void> =>
    axios
      .delete(`${base}/api/notifications/${id}`, { withCredentials: true })
      .then((r) => r.data),
}

export const notificationQueries = {
  // Used by the bell panel — fetches recent 20 notifications on mount
  // Real-time updates arrive via Socket.io (see Real-time Strategy section)
  recent: () =>
    queryOptions({
      queryKey: notificationKeys.list({ limit: 20 }),
      queryFn: () => notificationApi.getAll({ limit: 20 }),
    }),

  // Generic paginated query — used if a full notifications page is added later
  list: (filters?: NotificationFilters) =>
    queryOptions({
      queryKey: notificationKeys.list(filters),
      queryFn: () => notificationApi.getAll(filters),
    }),
}
```

Note: `GET /api/notifications` is not yet live (router is commented out in `app.ts`). Until it is, `notificationApi.getAll` will return a 404 and the bell panel will show no history on initial load. The Socket.io push still works for notifications that arrive during the session.

---

## `<NotificationBell />` Component

Placed in:

- Student layout topnav — `src/components/layout/Topnav.tsx`
- Agency sidebar header — `src/components/layout/AgencySidebar.tsx`

Both layouts render the same component. It is self-contained (owns its own query, mutations, and panel state).

```tsx
// src/components/layout/NotificationBell.tsx
import { useState, useEffect, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Bell } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover"
import { Button } from "#/components/ui/button"
import { notificationQueries, notificationKeys, notificationApi } from "#/queries/notification"
import { toast } from "sonner"

export function NotificationBell() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const { data } = useQuery(notificationQueries.recent())

  const notifications = data?.data ?? []
  const unreadCount = data?.meta.unreadCount ?? 0

  // Toast on new notification — fired by the Socket.io listener updating the cache
  // (see Real-time Strategy section for the socket setup)
  const prevNewestIdRef = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!notifications.length) return
    const newest = notifications[0]
    if (
      prevNewestIdRef.current !== undefined &&
      prevNewestIdRef.current !== newest.id &&
      !newest.isRead
    ) {
      toast(newest.title, { description: newest.body })
    }
    prevNewestIdRef.current = newest.id
  }, [notifications])

  const markAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkAllRead={() => markAllMutation.mutate()}
          isMarkingAll={markAllMutation.isPending}
        />
      </PopoverContent>
    </Popover>
  )
}
```

---

## Notification Panel

### Panel Layout

```text
┌──────────────────────────────────────────────┐
│  Notifications                [Mark all read] │
│  ────────────────────────────────────────     │
│                                               │
│  ● [Icon] Application accepted               │
│    Your app for XYZ Scholarship was...        │
│    2 hours ago                                │
│                                               │
│    [Icon] New message from Farhan Ali         │
│    "Hey, have you applied to..."              │
│    Yesterday                                  │
│                                               │
│  ● [Icon] Scholarship closing soon           │
│    ABC Grant closes in 3 days                 │
│    3 days ago                                 │
│                                               │
│  ────────────────────────────────────────     │
│  [View all]        (if more than 20 items)    │
└──────────────────────────────────────────────┘
```

Unread items have a left accent border and a slightly highlighted background. Read items are visually subdued. The blue dot (`●`) is a 6 px circle rendered only on unread items.

### Empty Panel State

When `notifications.length === 0`:

```text
┌──────────────────────────────────────────────┐
│  Notifications                                │
│  ────────────────────────────────────────     │
│                                               │
│         [BellOff icon]                        │
│         You're all caught up.                 │
│                                               │
└──────────────────────────────────────────────┘
```

---

## Notification Item

### Item Layout

```tsx
function NotificationItem({ notification, onClose }: { notification: Notification; onClose: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const href = getNotificationHref(notification)

  const markReadMutation = useMutation({
    mutationFn: () => notificationApi.markRead(notification.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })

  const deleteMutation = useMutation({
    mutationFn: () => notificationApi.delete(notification.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })

  function handleClick() {
    if (!notification.isRead) markReadMutation.mutate()
    if (href) {
      navigate({ to: href })
      onClose()
    }
  }

  return (
    <div
      className={cn(
        "group relative flex cursor-pointer gap-3 border-l-2 px-4 py-3 transition-colors hover:bg-accent",
        notification.isRead
          ? "border-transparent"
          : "border-emerald-500 bg-emerald-500/5",
      )}
      onClick={handleClick}
    >
      <div className="mt-0.5 shrink-0">
        <NotificationIcon type={notification.type} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm", !notification.isRead && "font-medium")}>
          {notification.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {notification.body}
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {formatRelative(new Date(notification.createdAt))}
        </p>
      </div>
      {/* Delete button — visible on hover */}
      <button
        className="absolute right-2 top-2 hidden rounded p-0.5 text-muted-foreground hover:text-foreground group-hover:block"
        onClick={(e) => {
          e.stopPropagation()
          deleteMutation.mutate()
        }}
      >
        <X className="size-3" />
      </button>
    </div>
  )
}
```

### Notification Icons

```tsx
function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "application_accepted":
      return <FileCheck className="size-4 text-emerald-500" />
    case "application_rejected":
      return <FileX className="size-4 text-red-500" />
    case "document_requested":
      return <Clock className="size-4 text-amber-500" />
    case "document_submitted":
      return <Inbox className="size-4 text-violet-500" />
    case "agency_approved":
      return <BadgeCheck className="size-4 text-emerald-500" />
    case "agency_rejected":
      return <ShieldX className="size-4 text-red-500" />
    default:
      return <Bell className="size-4 text-muted-foreground" />
  }
}
```

### Navigation by Type

```ts
function getNotificationHref(notification: Notification): string | null {
  const meta = notification.metadata as Record<string, string> | null

  switch (notification.type) {
    case "application_accepted":
    case "application_rejected":
    case "document_requested":
      return meta?.applicationId
        ? `/applications/${meta.applicationId}`
        : "/applications"

    case "document_submitted":
      return meta?.applicationId
        ? `/agency/applications/${meta.applicationId}`
        : "/agency/applications"

    case "agency_approved":
    case "agency_rejected":
      return "/agency/dashboard"

    default:
      return null
  }
}
```

Clicking a notification with no resolvable `href` marks it as read but does not navigate.

---

## Live Notification Events

The notification worker consumes BullMQ jobs and writes to the `notifications` table, then pushes the row via Socket.io. These are the types currently fired:

| Trigger | `type` | `title` | `metadata` keys | Recipient |
| ------- | ------ | ------- | --------------- | --------- |
| Agency step review → accepted | `application_accepted` | "Application Accepted" | `applicationId`, `scholarshipTitle` | Student |
| Agency step review → rejected | `application_rejected` | "Application Rejected" | `applicationId`, `reason` | Student |
| Agency step review → awaiting document | `document_requested` | "Document Requested" | `applicationId`, `stepId`, `note` | Student |
| Student uploads step document | `document_submitted` | "Document Submitted" | `applicationId`, `stepId`, `documentLabel` | Agency owner |
| Admin approves agency | `agency_approved` | "Agency Approved" | `agencyId`, `orgName` | Agency owner |
| Admin rejects agency | `agency_rejected` | "Agency Not Approved" | `agencyId`, `orgName`, `reason` | Agency owner |

`notifications.type` is a freeform `varchar` — no DB-level enum. The frontend must gracefully handle unknown types (generic bell icon, no navigation).

Not yet fired (no producer): new chat message, scholarship deadline reminder, new application received by agency.

---

## Toast Alerts

New notifications that arrive via polling while the user is actively using the app surface as sonner toasts.

### Toast Detection Logic

```tsx
// Inside <NotificationBell />
const prevNewestIdRef = useRef<string | undefined>(undefined)

useEffect(() => {
  if (!notifications.length) return
  const newest = notifications[0]  // list is sorted newest-first

  const isFirstLoad = prevNewestIdRef.current === undefined
  const isNewArrival = prevNewestIdRef.current !== newest.id
  const isUnread = !newest.isRead

  if (!isFirstLoad && isNewArrival && isUnread) {
    toast(newest.title, {
      description: newest.body,
      action: getNotificationHref(newest)
        ? {
            label: "View",
            onClick: () => {
              router.navigate({ to: getNotificationHref(newest)! })
            },
          }
        : undefined,
    })
  }

  prevNewestIdRef.current = newest.id
}, [notifications])
```

Only one toast fires per poll cycle regardless of how many new notifications arrived (only the newest is shown). The bell badge already communicates the full count.

### Toast Placement

Sonner is initialized in `__root.tsx` with `position="bottom-right"`. No special configuration needed for notification toasts — they use the default Toaster.

---

## Real-time Strategy

The backend runs a Socket.io `/notifications` namespace. On connection, the socket middleware verifies the session and sets `userId`; the handler immediately joins the socket to the user's personal room (`socket.join(userId)`). The notification worker emits the DB row directly to that room after inserting it.

### Connection

```ts
import { io } from "socket.io-client"
import { env } from "#/env"

const notifSocket = io(`${env.VITE_APP_BASE_URL}/notifications`, {
  withCredentials: true,
  autoConnect: false,
})
```

Connect when the `<NotificationBell />` mounts (or at the root layout level); disconnect on unmount.

### Receiving Notifications

The server emits a `notification` event with the full DB row as payload:

```ts
notifSocket.on("notification", (notification: Notification) => {
  // Prepend to the query cache
  queryClient.setQueryData(
    notificationKeys.list({ limit: 20 }),
    (old: PaginatedNotifications | undefined) => {
      if (!old) return old
      return {
        ...old,
        data: [notification, ...old.data.slice(0, 19)],
        meta: { ...old.meta, unreadCount: old.meta.unreadCount + 1 },
      }
    },
  )

  // Fire toast immediately — no polling lag
  toast(notification.title, {
    description: notification.body,
    action: getNotificationHref(notification)
      ? { label: "View", onClick: () => router.navigate({ to: getNotificationHref(notification)! }) }
      : undefined,
  })
})
```

### Initial Load

The Socket.io push only delivers notifications that arrive during the current session. Past notifications (unread count, history) require `GET /api/notifications` — which is not yet live (see [Known Backend Gaps](#known-backend-gaps)). Until the REST endpoint is available, `notificationQueries.recent()` will return nothing and the bell badge will only reflect notifications received since the page loaded.

---

## Animation Plan

### Bell icon — badge entrance

When `unreadCount` transitions from 0 to >0, the badge pops in with a spring:

```tsx
<AnimatePresence>
  {unreadCount > 0 && (
    <motion.span
      key="badge"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className="absolute -right-0.5 -top-0.5 ..."
    >
      {unreadCount > 99 ? "99+" : unreadCount}
    </motion.span>
  )}
</AnimatePresence>
```

When the count increments (new notification), give the bell a micro-wiggle:

```tsx
const controls = useAnimationControls()

useEffect(() => {
  if (prevCount !== undefined && unreadCount > prevCount) {
    controls.start({
      rotate: [0, -15, 14, -10, 8, -5, 0],
      transition: { duration: 0.5 },
    })
  }
}, [unreadCount])

<motion.div animate={controls}>
  <Bell className="size-5" />
</motion.div>
```

### Panel — notification list entrance (stagger)

```tsx
import { motion, AnimatePresence } from "motion/react"

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } }
const item = {
  hidden: { opacity: 0, x: 10 },
  show: { opacity: 1, x: 0, transition: { duration: 0.22 } },
}

<motion.div variants={container} initial="hidden" animate="show">
  {notifications.map((n) => (
    <motion.div key={n.id} variants={item}>
      <NotificationItem notification={n} onClose={() => setOpen(false)} />
    </motion.div>
  ))}
</motion.div>
```

### New notification — slide in from top

When a new notification is prepended to the list (via polling or SSE), animate it down:

```tsx
<AnimatePresence initial={false}>
  {notifications.map((n) => (
    <motion.div
      key={n.id}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
    >
      <NotificationItem notification={n} onClose={() => setOpen(false)} />
    </motion.div>
  ))}
</AnimatePresence>
```

Using `height: 0 → "auto"` via Motion's layout animation avoids the need to know the item height upfront.

### Read state — cross-fade

When a notification transitions from unread to read (after `markRead` mutation), the left border and background highlight should cross-fade rather than snap:

```tsx
<motion.div
  className={cn("border-l-2 px-4 py-3 ...", notification.isRead ? "border-transparent" : "border-emerald-500 bg-emerald-500/5")}
  animate={{
    borderColor: notification.isRead ? "transparent" : "rgb(16 185 129)",
    backgroundColor: notification.isRead ? "transparent" : "rgba(16,185,129,0.05)",
  }}
  transition={{ duration: 0.25 }}
>
```

---

## Backend Contract Reference

### Socket.io (live)

The `/notifications` namespace is live. On connection, the socket joins the user's personal room; the notification worker emits a `notification` event to that room after inserting each row.

| Namespace | Event | Direction | Payload |
| --------- | ----- | --------- | ------- |
| `/notifications` | `notification` | Server → Client | Full `Notification` DB row |

No client-emitted events — the namespace is receive-only.

### REST (planned — not yet live)

`notificationsRouter` is commented out in `app.ts`. These endpoints need to be implemented before the bell panel can show notification history on initial load:

| Endpoint | Method | Auth | Description |
| -------- | ------ | ---- | ----------- |
| `/api/notifications` | `GET` | required | Paginated list for current user, newest-first |
| `/api/notifications/:id/read` | `PATCH` | required | Mark one notification as read |
| `/api/notifications/read-all` | `PATCH` | required | Mark all as read |
| `/api/notifications/:id` | `DELETE` | required | Hard-delete one notification |

Planned query params for `GET /api/notifications`:

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Results per page |
| `isRead` | boolean | — | Filter unread (`false`) or read (`true`) only |

Planned response shape — `unreadCount` in meta should reflect the **total** unread count, not just the current page, so the bell badge needs only one request:

```json
{
  "data": [{ "id": "...", "type": "...", "title": "...", "body": "...", "isRead": false, "metadata": {}, "createdAt": "..." }],
  "meta": { "total": 12, "page": 1, "limit": 20, "totalPages": 1, "unreadCount": 5 }
}
```

---

## Known Backend Gaps

**1. No `notificationsRouter` implemented.**
`notificationsRouter` is commented out in `app.ts` — the line reads `// app.use('/api/notifications', notificationsRouter)`. The REST endpoints (list, mark-read, delete) do not exist. Socket.io push works for live delivery, but the bell panel cannot load notification history or badge count on initial page load until the REST API is wired up.

**2. `notifications.type` is freeform.**
`type` is `varchar` with no DB-level enum constraint. The frontend `switch` must handle unknown values gracefully (generic icon, no navigation).

**3. Missing notification producers.**
Several important events have no producer yet: new chat message (recipient gets no notification), new application received by agency, scholarship deadline reminder.

**4. No push notification integration.**
The `metadata` jsonb field is flexible enough to support Web Push later, but no push subscription management or service worker exists yet.
