# Admin

## Overview

The admin is a privileged platform operator — not a student, alumni, or agency member. Admins manage the entire platform: they review and approve (or reject) agency applications, moderate content, manage users, control the external scholarship scraper, and monitor platform health.

Admin accounts are **not created through the public signup flow**. They are provisioned via a seed script or promoted by an existing admin using the better-auth admin plugin's `setRole` API.

All admin pages live under `/admin/*` and share a dedicated admin sidebar shell, separate from the agency shell.

---

## Responsibilities

| Area | What Admin Does |
| ---- | --------------- |
| **Agency review** | Inspect pending agency applications (documents, details) → approve or reject with a reason |
| **User management** | View all platform users, ban abusive accounts, unban, inspect profile |
| **Content moderation** | Browse all scholarships and blogs; force-remove violating content |
| **Scraper sources** | Add, edit, activate/deactivate external scholarship scrapers |
| **Platform stats** | View aggregate dashboard: users, agencies, scholarships, applications, blogs |
| **Audit log** | Every admin action is logged with timestamp, target, and optional notes |

---

## Admin Account Provisioning

### Seed script (local / first deploy)

```bash
pnpm --filter=api db:seed-admin
```

Creates one admin user from env vars `ADMIN_EMAIL` + `ADMIN_PASSWORD`. Idempotent — safe to re-run.

### Promote existing user (production)

```ts
// Run once from a trusted server context (e.g. a one-off script)
await auth.api.setRole({
  headers: adminRequestHeaders,
  body: { userId: "<target-user-id>", role: "admin" },
})
```

Uses the better-auth admin plugin. The target user's `role` column is updated to `"admin"`. On their next session refresh they are redirected to `/admin/dashboard`.

---

## Auth Guard

### Backend middleware

```ts
// src/middleware/admin.middleware.ts
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "admin") {
    return next(createHttpError.Forbidden("Admin access required"))
  }
  next()
}
```

All `/api/admin/*` routes use `requireAuth` + `requireAdmin`.

### Frontend layout guard

```ts
export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient.ensureQueryData(authQueries.session())
    const session = result?.data
    if (!session) throw redirect({ to: "/auth/login" })
    if (session.user.role !== "admin") throw redirect({ to: "/home" })
  },
  component: AdminLayout,
})
```

Regular users who navigate to `/admin/*` are redirected to `/home`.

---

## API (Backend)

All routes: `requireAuth` + `requireAdmin`.

---

### Platform Stats

#### `GET /api/admin/stats`

Returns a single aggregated stats object for the dashboard.

**Response `200`:**

```json
{
  "data": {
    "totalUsers": 1240,
    "totalStudents": 1100,
    "totalAlumni": 85,
    "totalAgencyUsers": 52,
    "pendingAgencies": 7,
    "approvedAgencies": 38,
    "rejectedAgencies": 4,
    "totalScholarships": 312,
    "publishedScholarships": 198,
    "totalApplications": 4821,
    "totalBlogs": 93,
    "publishedBlogs": 71
  }
}
```

---

### Agency Management

#### `GET /api/admin/agencies`

List all agencies. Supports filtering by status.

**Query params:**

| Param    | Type   | Notes                                   |
| -------- | ------ | --------------------------------------- |
| `status` | string | `pending`, `approved`, `rejected` — omit for all |
| `page`   | int    | Default `1`                             |
| `limit`  | int    | Default `20`                            |

**Response `200`:** paginated array of `AdminAgency` objects (without full document list).

---

#### `GET /api/admin/agencies/:id`

Full agency detail including all uploaded verification documents.

**Response `200`:** `AdminAgencyDetail` — agency fields + `documents[]` + `owner` (name, email).

**Errors:** `404` if not found.

---

#### `POST /api/admin/agencies/:id/approve`

Approve a pending agency.

**Business rules:**
- Agency `status` must be `pending`. Returns `409` if already approved or rejected.
- Sets `status = "approved"`, `approvedAt = now()`.
- Queues email notification to agency owner via BullMQ `email` queue.
- Creates in-app notification for agency owner via `notifications` table.
- Writes an `admin_audit_logs` row: `action = "approve_agency"`.

**Response `200`:** updated agency object.

---

#### `POST /api/admin/agencies/:id/reject`

Reject a pending agency with a required reason.

**Request body:**

```json
{ "reason": "Documents are illegible. Please re-upload." }
```

**Business rules:**
- `reason` is required — returns `400` if missing.
- Sets `status = "rejected"`, `rejectionReason = reason`.
- Queues rejection email to agency owner (includes the reason).
- Creates in-app notification for agency owner.
- Writes an `admin_audit_logs` row: `action = "reject_agency"`, `notes = reason`.

**Response `200`:** updated agency object.

---

### User Management

Backed by the **better-auth admin plugin** — methods called via `auth.api.*`.

#### `GET /api/admin/users`

List all platform users.

**Query params:**

| Param    | Type    | Notes                                               |
| -------- | ------- | --------------------------------------------------- |
| `role`   | string  | `student`, `alumni`, `agency`, `admin`              |
| `banned` | boolean | `true` to show only banned users                    |
| `search` | string  | Partial match on name or email                      |
| `page`   | int     | Default `1`                                         |
| `limit`  | int     | Default `20`                                        |

**Response `200`:** paginated array of `AdminUser` objects.

---

#### `GET /api/admin/users/:id`

Full user profile. Includes role, ban status, onboarding state, and — if the user is an agency owner — the linked agency.

**Response `200`:** `AdminUserDetail`.

---

#### `POST /api/admin/users/:id/ban`

Ban a user from the platform.

**Request body:**

```json
{ "reason": "Repeated spam in applications." }
```

**Business rules:**
- Calls `auth.api.banUser({ userId, banReason: reason })` (better-auth admin plugin).
- Banned users cannot sign in — existing sessions are revoked.
- If the user is an agency owner, the agency is **not** automatically suspended — admin must handle that separately via the agency management endpoints.
- Writes an `admin_audit_logs` row: `action = "ban_user"`, `notes = reason`.

**Response `200`:** `{ message: "User banned." }`.

---

#### `POST /api/admin/users/:id/unban`

Lift a ban.

**Business rules:**
- Calls `auth.api.unbanUser({ userId })`.
- Writes an `admin_audit_logs` row: `action = "unban_user"`.

**Response `200`:** `{ message: "User unbanned." }`.

---

### Content Moderation

#### `GET /api/admin/scholarships`

List all scholarships across all agencies (any status, including drafts). For oversight only — not exposed to students.

**Query params:** `agencyId`, `status`, `type` (`internal` | `external`), `page`, `limit`.

**Response `200`:** paginated array of scholarships with agency name included.

---

#### `DELETE /api/admin/scholarships/:id`

Force-remove a scholarship (admin override, regardless of status or soft-delete state). Used when a scholarship violates platform policies.

**Business rules:**
- Hard delete — removes the row from `scholarships` (and cascades to `scholarship_steps`, `applications`).
- Notifies the agency owner via in-app notification.
- Writes an `admin_audit_logs` row: `action = "remove_scholarship"`.

**Response `200`:** `{ message: "Scholarship removed." }`.

---

#### `GET /api/admin/blogs`

List all blogs across all agencies (any status). For oversight only.

**Query params:** `agencyId`, `status` (`draft` | `published`), `page`, `limit`.

**Response `200`:** paginated array of blog objects with agency name and author name.

---

#### `DELETE /api/admin/blogs/:id`

Force-remove a blog post (admin override).

**Business rules:**
- Hard delete — removes from `blogs`.
- Notifies the blog author via in-app notification.
- Writes an `admin_audit_logs` row: `action = "remove_blog"`.

**Response `200`:** `{ message: "Blog removed." }`.

---

### Scraper Source Management

Documented in [scholarships.md](./scholarships.md) — Admin Routes for Scraper Sources section. Endpoints:

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `GET /api/admin/scraper-sources` | GET | List all scraper sources |
| `POST /api/admin/scraper-sources` | POST | Add new source, registers BullMQ cron job |
| `PATCH /api/admin/scraper-sources/:id` | PATCH | Update `isActive`, `cronSchedule`, or `scraperKey` |

---

### Audit Log

#### `GET /api/admin/audit-logs`

Paginated log of all admin actions.

**Query params:** `adminId`, `action`, `targetType`, `page`, `limit`.

**Response `200`:** paginated array of `AdminAuditLog` objects.

---

## Database Schema

### `admin_audit_logs`

```ts
export const adminAuditLogs = pgTable("admin_audit_logs", {
  id:         varchar("id").primaryKey().$defaultFn(() => createId()),
  adminId:    varchar("admin_id").notNull().references(() => user.id),
  action:     varchar("action").notNull(),
  // "approve_agency" | "reject_agency" | "ban_user" | "unban_user"
  // | "remove_scholarship" | "remove_blog"
  targetType: varchar("target_type").notNull(),
  // "agency" | "user" | "scholarship" | "blog"
  targetId:   varchar("target_id").notNull(),
  notes:      text("notes"),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
})
```

**Indexes:** `(adminId)`, `(targetType, targetId)`, `(createdAt DESC)`.

The `agencies` table already has `status`, `rejectionReason`, and `approvedAt` columns (added during onboarding module). No new columns are needed for approval/rejection.

The better-auth admin plugin adds `banned` (boolean), `banReason` (text), and `bannedAt` (timestamp) to the `user` table automatically when the plugin is enabled.

---

## Module Location

```text
src/app/admin/
├── admin.route.ts          ← mounts all sub-routers under /api/admin
├── stats/
│   ├── stats.route.ts
│   ├── stats.controller.ts
│   └── stats.service.ts
├── agencies/
│   ├── agencies.route.ts
│   ├── agencies.controller.ts
│   └── agencies.service.ts
├── users/
│   ├── users.route.ts
│   ├── users.controller.ts
│   └── users.service.ts
├── content/
│   ├── content.route.ts
│   ├── content.controller.ts
│   └── content.service.ts    ← scholarships + blogs moderation
└── audit/
    ├── audit.route.ts
    ├── audit.controller.ts
    └── audit.service.ts
```

---

## Web (Frontend)

### Route Map

| URL | Component | Purpose |
| --- | --------- | ------- |
| *(layout)* | `routes/admin.tsx` | Auth guard (role = admin), admin shell |
| `/admin/dashboard` | `AdminDashboardPage` | Platform stats overview |
| `/admin/agencies` | `AdminAgenciesPage` | Agency list with status filter tabs |
| `/admin/agencies/$id` | `AdminAgencyDetailPage` | Full detail + approve / reject actions |
| `/admin/users` | `AdminUsersPage` | User list with role + ban filters |
| `/admin/users/$id` | `AdminUserDetailPage` | User profile + ban / unban |
| `/admin/scholarships` | `AdminScholarshipsPage` | All scholarships (oversight) |
| `/admin/blogs` | `AdminBlogsPage` | All blogs (moderation) |
| `/admin/scraper-sources` | `AdminScraperSourcesPage` | Scraper source CRUD |
| `/admin/audit-log` | `AdminAuditLogPage` | Paginated action history |

### TypeScript Types

```ts
interface PlatformStats {
  totalUsers: number
  totalStudents: number
  totalAlumni: number
  totalAgencyUsers: number
  pendingAgencies: number
  approvedAgencies: number
  rejectedAgencies: number
  totalScholarships: number
  publishedScholarships: number
  totalApplications: number
  totalBlogs: number
  publishedBlogs: number
}

interface AdminAgency {
  id: string
  name: string
  slug: string
  status: "pending" | "approved" | "rejected"
  rejectionReason: string | null
  ownerName: string
  ownerEmail: string
  createdAt: string
  updatedAt: string
}

interface AdminAgencyDetail extends AdminAgency {
  description: string | null
  websiteUrl: string | null
  logoUrl: string | null
  bio: string | null
  licenseNumber: string | null
  documents: Array<{
    id: string
    type: string
    url: string
    uploadedAt: string
  }>
}

interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  banned: boolean
  banReason: string | null
  onboardingCompleted: boolean
  createdAt: string
}

interface AdminUserDetail extends AdminUser {
  agency: AdminAgency | null  // populated if user is agency owner
}

interface ScraperSource {
  id: string
  name: string
  baseUrl: string
  scraperKey: string
  cronSchedule: string
  isActive: boolean
  lastScrapedAt: string | null
  createdAt: string
}

interface AdminAuditLog {
  id: string
  adminId: string
  adminName: string
  action: "approve_agency" | "reject_agency" | "ban_user" | "unban_user" | "remove_scholarship" | "remove_blog"
  targetType: "agency" | "user" | "scholarship" | "blog"
  targetId: string
  notes: string | null
  createdAt: string
}

interface AdminFilters {
  page?: number
  limit?: number
}

interface AdminAgencyFilters extends AdminFilters {
  status?: "pending" | "approved" | "rejected"
}

interface AdminUserFilters extends AdminFilters {
  role?: string
  banned?: boolean
  search?: string
}

interface AdminAuditFilters extends AdminFilters {
  adminId?: string
  action?: string
  targetType?: string
}
```

### `queries/admin.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const adminKeys = {
  all: ["admin"] as const,
  stats: () => [...adminKeys.all, "stats"] as const,
  agencies: {
    all: ["admin", "agencies"] as const,
    list: (filters?: AdminAgencyFilters) => [...adminKeys.agencies.all, "list", filters] as const,
    detail: (id: string) => [...adminKeys.agencies.all, "detail", id] as const,
  },
  users: {
    all: ["admin", "users"] as const,
    list: (filters?: AdminUserFilters) => [...adminKeys.users.all, "list", filters] as const,
    detail: (id: string) => [...adminKeys.users.all, "detail", id] as const,
  },
  scraperSources: {
    all: ["admin", "scraper-sources"] as const,
    list: () => [...adminKeys.scraperSources.all, "list"] as const,
  },
  auditLog: (filters?: AdminAuditFilters) => [...adminKeys.all, "audit-log", filters] as const,
}

export const adminApi = {
  getStats: (): Promise<PlatformStats> =>
    axios.get(`${base}/api/admin/stats`, { withCredentials: true }).then(r => r.data.data),

  // Agencies
  listAgencies: (filters?: AdminAgencyFilters) =>
    axios.get(`${base}/api/admin/agencies`, { params: filters, withCredentials: true }).then(r => r.data),
  getAgency: (id: string): Promise<AdminAgencyDetail> =>
    axios.get(`${base}/api/admin/agencies/${id}`, { withCredentials: true }).then(r => r.data.data),
  approveAgency: (id: string) =>
    axios.post(`${base}/api/admin/agencies/${id}/approve`, {}, { withCredentials: true }).then(r => r.data),
  rejectAgency: (id: string, reason: string) =>
    axios.post(`${base}/api/admin/agencies/${id}/reject`, { reason }, { withCredentials: true }).then(r => r.data),

  // Users
  listUsers: (filters?: AdminUserFilters) =>
    axios.get(`${base}/api/admin/users`, { params: filters, withCredentials: true }).then(r => r.data),
  getUser: (id: string): Promise<AdminUserDetail> =>
    axios.get(`${base}/api/admin/users/${id}`, { withCredentials: true }).then(r => r.data.data),
  banUser: (id: string, reason: string) =>
    axios.post(`${base}/api/admin/users/${id}/ban`, { reason }, { withCredentials: true }).then(r => r.data),
  unbanUser: (id: string) =>
    axios.post(`${base}/api/admin/users/${id}/unban`, {}, { withCredentials: true }).then(r => r.data),

  // Scraper sources
  listScraperSources: (): Promise<ScraperSource[]> =>
    axios.get(`${base}/api/admin/scraper-sources`, { withCredentials: true }).then(r => r.data.data),
  createScraperSource: (data: Omit<ScraperSource, "id" | "lastScrapedAt" | "createdAt">) =>
    axios.post(`${base}/api/admin/scraper-sources`, data, { withCredentials: true }).then(r => r.data),
  updateScraperSource: (id: string, data: Partial<Pick<ScraperSource, "isActive" | "cronSchedule" | "scraperKey">>) =>
    axios.patch(`${base}/api/admin/scraper-sources/${id}`, data, { withCredentials: true }).then(r => r.data),

  // Audit log
  listAuditLogs: (filters?: AdminAuditFilters) =>
    axios.get(`${base}/api/admin/audit-logs`, { params: filters, withCredentials: true }).then(r => r.data),
}

export const adminQueries = {
  stats: () =>
    queryOptions({ queryKey: adminKeys.stats(), queryFn: () => adminApi.getStats(), staleTime: 30_000 }),
  agencies: (filters?: AdminAgencyFilters) =>
    queryOptions({ queryKey: adminKeys.agencies.list(filters), queryFn: () => adminApi.listAgencies(filters) }),
  agency: (id: string) =>
    queryOptions({ queryKey: adminKeys.agencies.detail(id), queryFn: () => adminApi.getAgency(id) }),
  users: (filters?: AdminUserFilters) =>
    queryOptions({ queryKey: adminKeys.users.list(filters), queryFn: () => adminApi.listUsers(filters) }),
  user: (id: string) =>
    queryOptions({ queryKey: adminKeys.users.detail(id), queryFn: () => adminApi.getUser(id) }),
  scraperSources: () =>
    queryOptions({ queryKey: adminKeys.scraperSources.list(), queryFn: () => adminApi.listScraperSources() }),
  auditLog: (filters?: AdminAuditFilters) =>
    queryOptions({ queryKey: adminKeys.auditLog(filters), queryFn: () => adminApi.listAuditLogs(filters) }),
}
```

### Admin Layout (`routes/admin.tsx`)

#### Shell Structure

```text
bg-[#060e0f]  h-screen  overflow-hidden  relative
  ├── Noise overlay (fixed, inset-0, pointer-events-none, opacity-[0.12], mix-blend-mode: overlay)
  ├── Ambient orb (fixed, top-0, right-0, w-96, h-96, radial-gradient indigo, blur-[100px], opacity-15)
  ├── <AdminSidebar /> (fixed, left-0, top-0, h-full, w-64, z-20)
  └── <main> (ml-64, flex-1, h-screen, overflow-y-auto, p-8, relative, z-10)
        <Outlet />
```

Color accent for admin is **indigo** (not emerald — distinct from the agency shell to signal elevated access).

### Sidebar (`src/components/layout/admin-sidebar.tsx`)

#### Admin Identity Block

Platform name + "Admin Panel" label. No avatar — admin is a platform role, not a named profile.

```tsx
<div className="flex flex-col items-center gap-2 px-6 py-8">
  <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-500/15 shadow-[0_0_20px_rgba(99,102,241,0.25)]">
    <ShieldCheck className="size-6 text-indigo-400" />
  </div>
  <p className="font-semibold text-sm text-white">Admin Panel</p>
  <p className="text-white/40 text-xs">{session.user.email}</p>
</div>
```

#### Nav Items

| Label | Icon | `to` |
| ----- | ---- | ---- |
| Dashboard | `LayoutDashboard` | `/admin/dashboard` |
| Agencies | `Building2` | `/admin/agencies` |
| Users | `Users` | `/admin/users` |
| Scholarships | `GraduationCap` | `/admin/scholarships` |
| Blogs | `BookText` | `/admin/blogs` |
| Scraper Sources | `Rss` | `/admin/scraper-sources` |
| Audit Log | `ClipboardList` | `/admin/audit-log` |

Active item: `bg-indigo-500/10 text-indigo-400`. Inactive: `text-white/50 hover:bg-white/5 hover:text-white/80`.

Active accent bar uses `layoutId="admin-sidebar-active-bar"` with indigo glow: `shadow-[0_0_8px_#818cf8]`.

### Dashboard (`/admin/dashboard`)

```ts
export const Route = createFileRoute("/admin/dashboard")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(adminQueries.stats()),
  component: AdminDashboardPage,
})
```

Stats grid (`grid-cols-2 lg:grid-cols-4`):

| Card | Value | Accent |
| ---- | ----- | ------ |
| Total Users | `stats.totalUsers` | indigo |
| Pending Agencies | `stats.pendingAgencies` | amber — with "Review" link to `/admin/agencies?status=pending` |
| Published Scholarships | `stats.publishedScholarships` | emerald |
| Total Applications | `stats.totalApplications` | emerald |
| Published Blogs | `stats.publishedBlogs` | blue |
| Approved Agencies | `stats.approvedAgencies` | emerald |

Pending agencies card pulses amber when `pendingAgencies > 0` to draw attention.

### Agency List (`/admin/agencies`)

Filter tabs: **All · Pending · Approved · Rejected**. Active tab stored in URL search param `?status=`.

```ts
export const Route = createFileRoute("/admin/agencies")({
  validateSearch: (search) => ({ status: search.status as AdminAgencyFilters["status"] }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(adminQueries.agencies(deps)),
  component: AdminAgenciesPage,
})
```

Agency row layout:

```text
┌──────────────────────────────────────────────────────────┐
│  Agency name         Owner: Jane Doe (jane@example.com)  │
│  Submitted: 2 days ago        [Status badge]             │
│  [ Review → ]                                            │
└──────────────────────────────────────────────────────────┘
```

Status badge colors:

| Status | Colors |
| ------ | ------ |
| pending | `bg-amber-500/10 text-amber-400 border-amber-500/20` |
| approved | `bg-emerald-500/10 text-emerald-400 border-emerald-500/20` |
| rejected | `bg-red-500/10 text-red-400 border-red-500/20` |

### Agency Detail (`/admin/agencies/$id`)

Two-column layout: left (agency info, bio, website, founded, registration, license), right (uploaded documents as downloadable links).

**Action buttons** — shown only when `status === "pending"`:

```tsx
<div className="flex gap-3">
  <Button onClick={() => approveMutation.mutate(agency.id)} className="bg-emerald-600 hover:bg-emerald-500">
    Approve
  </Button>
  <Button variant="destructive" onClick={() => setRejectDialogOpen(true)}>
    Reject
  </Button>
</div>
```

**Reject dialog** — shadcn `Dialog` with a required `Textarea` for the rejection reason. Submit is disabled until at least 10 characters are entered.

After approve or reject:

```ts
const approveMutation = useMutation({
  mutationFn: (id: string) => adminApi.approveAgency(id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: adminKeys.agencies.all })
    queryClient.invalidateQueries({ queryKey: adminKeys.stats() })
    toast.success("Agency approved.")
    router.navigate({ to: "/admin/agencies" })
  },
})
```

### User List (`/admin/users`)

Search bar (debounced 300ms) + Role filter + "Show banned only" toggle. All stored in URL search params.

User row:

```text
┌──────────────────────────────────────────────────────────┐
│  Avatar  Name                    Email                   │
│          Role badge  Joined: 3 months ago                │
│          [Banned badge if applicable]    [ View → ]      │
└──────────────────────────────────────────────────────────┘
```

### User Detail (`/admin/users/$id`)

Shows full profile. Ban/Unban button in the top-right corner.

**Ban dialog** — shadcn `AlertDialog` with a required reason `Input`. **Unban** — direct `AlertDialog` confirm (no reason needed).

### Scraper Sources (`/admin/scraper-sources`)

Table layout with columns: Name, Scraper Key, Cron Schedule, Status (Active / Inactive), Last Scraped, Actions.

**Add source button** opens a dialog form:

| Field | Notes |
| ----- | ----- |
| Name | Human label (e.g. "Scholarship.com") |
| Base URL | Root URL of the scraped site |
| Scraper Key | Must match a key in `scraperFunctions` registry |
| Cron Schedule | Standard cron expression (e.g. `0 2 * * *`) |
| Active | Toggle — starts active by default |

Inline toggle switch in each row activates/deactivates without opening a dialog.

### Audit Log (`/admin/audit-log`)

Paginated table: Date/Time, Admin, Action, Target Type, Target ID (linked to detail page if applicable), Notes.

Action display names:

| Action key | Display |
| ---------- | ------- |
| `approve_agency` | Approved Agency |
| `reject_agency` | Rejected Agency |
| `ban_user` | Banned User |
| `unban_user` | Unbanned User |
| `remove_scholarship` | Removed Scholarship |
| `remove_blog` | Removed Blog |

---

## Animation Plan

### Sidebar — entrance

```tsx
<motion.aside initial={{ x: -256, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
  transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}>
```

Active accent bar uses `layoutId="admin-sidebar-active-bar"` — spring-slides between nav items.

### Dashboard — stats card stagger

```tsx
{cards.map((card, i) => (
  <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.07, duration: 0.35 }}>
    <StatCard {...card} />
  </motion.div>
))}
```

Pending agencies card — amber pulse when count > 0:

```tsx
{stats.pendingAgencies > 0 && (
  <motion.div animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 2 }}
    className="absolute top-2 right-2 size-2 rounded-full bg-amber-400" />
)}
```

### Agency / User lists — row stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } }
const item = { hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.28 } } }
```

### Approve / Reject dialog — spring mount

```tsx
<motion.div initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 340, damping: 28 }}>
```

---

## Backend Contract Reference

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `GET /api/admin/stats` | GET | Platform-wide aggregate stats |
| `GET /api/admin/agencies` | GET | List agencies (`?status=`) |
| `GET /api/admin/agencies/:id` | GET | Agency detail with documents |
| `POST /api/admin/agencies/:id/approve` | POST | Approve pending agency |
| `POST /api/admin/agencies/:id/reject` | POST | Reject pending agency (requires `reason`) |
| `GET /api/admin/users` | GET | List users (`?role=`, `?banned=`, `?search=`) |
| `GET /api/admin/users/:id` | GET | User detail |
| `POST /api/admin/users/:id/ban` | POST | Ban user (requires `reason`) |
| `POST /api/admin/users/:id/unban` | POST | Unban user |
| `GET /api/admin/scholarships` | GET | All scholarships (oversight) |
| `DELETE /api/admin/scholarships/:id` | DELETE | Force-remove scholarship |
| `GET /api/admin/blogs` | GET | All blogs (moderation) |
| `DELETE /api/admin/blogs/:id` | DELETE | Force-remove blog |
| `GET /api/admin/scraper-sources` | GET | List scraper sources |
| `POST /api/admin/scraper-sources` | POST | Add scraper source |
| `PATCH /api/admin/scraper-sources/:id` | PATCH | Update scraper source |
| `GET /api/admin/audit-logs` | GET | Paginated admin action history |
