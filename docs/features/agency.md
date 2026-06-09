# Agency

## Overview

Agencies are organizations that post scholarships, publish blog posts, and manage student applications. An agency-admin signs up, completes onboarding (see [onboarding.md](./onboarding.md)), and waits for admin approval before the agency can do anything. Agency-moderators are invited by the agency-admin — they cannot self-register.

Agency multi-tenancy is handled by the **better-auth Organization plugin**. Every agency is a better-auth `organization`. The `agencies` table extends the org with platform-specific fields.

All agency pages live under `/agency/*` and share a persistent sidebar shell.

---

## Roles & Permissions

Two roles exist within every agency. The **owner** is the person who signed up and completed onboarding. **Moderators** are invited by the owner.

| Capability                          | Owner | Moderator |
| ----------------------------------- | :---: | :-------: |
| View dashboard & stats              | ✅    | ✅        |
| Post / edit / publish scholarships  | ✅    | ✅        |
| Close / delete scholarships         | ✅    | ❌        |
| Process applications                | ✅    | ✅        |
| Create / edit / publish blogs       | ✅    | ✅        |
| Delete blogs                        | ✅    | ❌        |
| Edit agency profile                 | ✅    | ❌        |
| Invite moderators                   | ✅    | ❌        |
| Remove moderators                   | ✅    | ❌        |

Permissions are enforced on the backend via `requirePermission({ resource: ['action'] })` (better-auth Organization plugin RBAC). The owner maps to the built-in `owner` role; moderators map to a custom `moderator` role with the appropriate permission set.

Blog-specific permissions are documented in detail in [blogs.md](./blogs.md).

---

## End-to-End Flows

### Signup & Onboarding

```text
1. Agency-admin signs up → email verification → /agency-onboarding wizard
2. Wizard completion:
   a. Creates better-auth organization (name, slug)
   b. Sets agency-admin as org owner
   c. Creates agencies row (status: pending)
   d. Uploads logo → Cloudinary scholarship-hunt/agencies/
   e. Saves verification documents to agency_documents table
3. Agency status = pending — cannot post scholarships, blogs, or process applications yet
4. After onboarding, agency owner lands on /agency/dashboard which shows an "Under Review" screen
5. Admin reviews → POST /api/admin/agencies/:id/approve (or /reject)
6. Agency-admin notified by email + in-app notification
7. On next login / session refresh, dashboard detects approved status and shows the real dashboard
```

### Moderator Invite Flow

```text
1. Agency-admin calls POST /api/agency/invite { email }
2. Backend calls better-auth org invitation → invitation email sent
3. Invitee clicks link:
   - Has account → logs in, joined as org member (role: moderator)
   - No account → creates account (email pre-verified), joined as moderator
4. Agency-admin optionally notified of acceptance
```

---

## API (Backend)

All agency routes require `requireAuth`. Agency-scoped routes additionally verify org membership via better-auth.

### Onboarding

#### `GET /api/agency/onboarding/status`

**Response `200`:** `{ data: { completed: boolean, agency: null | AgencyObject }, message }`

---

#### `POST /api/agency/onboarding/complete`

Submit the agency onboarding form. Creates the better-auth organization, the `agencies` row, and saves documents.

**Content-Type:** `multipart/form-data`

| Field           | Type     | Required | Notes                                              |
| --------------- | -------- | -------- | -------------------------------------------------- |
| `name`          | string   | yes      | Agency name — becomes org name                     |
| `description`   | string   | no       |                                                    |
| `websiteUrl`    | string   | no       | Must be a valid URL                                |
| `logo`          | file     | no       | Uploaded to `scholarship-hunt/agencies/`           |
| `documents`     | file[]   | yes      | One or more verification document files            |
| `documentTypes` | string[] | yes      | Label per document — must match `documents` length |

**Business rules:** `documents` and `documentTypes` must have the same array length. Agency `slug` auto-generated from name. Status set to `pending` on creation. Returns `409` if agencies row already exists for this org.

**Response `201`:** agency object with `status: "pending"`.

---

### Agency Management

#### `GET /api/agency`

Get current user's agency profile. Available to both agency-admin and agency-moderator.

**Response `200`:** full agency object including `documents[]`.

**Errors:** `403` (not a member of any agency), `404` (agency record not found).

---

#### `PUT /api/agency`

Update agency profile. Agency-admin only (`requirePermission({ agency: ['update'] })`).

**Content-Type:** `multipart/form-data`

| Field         | Notes                              |
| ------------- | ---------------------------------- |
| `description` | Updated description                |
| `websiteUrl`  | Updated URL                        |
| `logo`        | Replaces existing logo on Cloudinary |

**Business rules:** Agency `name` is not updatable here (managed by better-auth). `status` is not updatable — only admin can change it. New logo upload deletes old Cloudinary asset first.

---

### Team Management

#### `GET /api/agency/members`

List all org members. Requires `requirePermission({ team: ['invite'] })`.

**Response `200`:** array of `{ id, userId, name, email, role, joinedAt }`.

---

#### `POST /api/agency/invite`

Invite a user as a moderator. Requires `requirePermission({ team: ['invite'] })`.

**Request body:** `{ "email": "jane@example.com" }`

**Business rules:** Agency must be `approved`. Returns `409` if email is already a member. Invite goes through better-auth org invitation → BullMQ `email` queue.

---

#### `DELETE /api/agency/members/:memberId`

Remove a moderator. Requires `requirePermission({ team: ['remove'] })`.

**Business rules:** Cannot remove self (the owner). Calls better-auth org member removal.

---

### Admin Actions

> Admin routes planned under `/api/admin/agencies`. Require `requirePermission({ agency: ['verify'] })`.

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `GET /api/admin/agencies` | GET | List agencies with optional `?status=pending` filter |
| `GET /api/admin/agencies/:id` | GET | Full agency details including documents |
| `POST /api/admin/agencies/:id/approve` | POST | Sets `status = approved`, triggers email + in-app notification |
| `POST /api/admin/agencies/:id/reject` | POST | Body: `{ reason }`. Sets `status = rejected`, stores `rejection_reason`, triggers notifications |

---

### Approval Gate Middleware

```ts
// src/middleware/agency.middleware.ts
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
router.post('/scholarships', requireAuth, requirePermission({ scholarship: ['create'] }), requireApprovedAgency, controller.create)
```

### Module Location

```text
src/app/agency/
├── agency.route.ts
├── agency.controller.ts
├── agency.service.ts
└── agency.schema.ts
```

`/api/agency/*` → registered from `agency` module.

---

## Web (Frontend)

### Route Map

| URL | Component | Purpose |
| --- | --------- | ------- |
| *(layout)* | `routes/agency.tsx` | Auth guard, shell, sidebar |
| `/agency/dashboard` | `DashboardPage` | Stats overview (or "Under Review" if pending) |
| `/agency/profile` | `AgencyProfilePage` | Edit agency profile |
| `/agency/scholarship` | `AgencyScholarshipsPage` | List all agency scholarships |
| `/agency/scholarship/create` | `CreateScholarshipPage` | Create a new scholarship |
| `/agency/scholarship/$id` | `EditScholarshipPage` | Edit existing scholarship |
| `/agency/scholarship/$id/applications` | `ScholarshipApplicationsPage` | Review applications |
| `/agency/blogs` | `AgencyBlogsPage` | List agency blog posts (see [blogs.md](./blogs.md)) |
| `/agency/blogs/create` | `CreateBlogPage` | Write a new blog post |
| `/agency/blogs/$id/edit` | `EditBlogPage` | Edit an existing blog post |
| `/agency/messages` | *(see [chat.md](./chat.md))* | Messaging |

### TypeScript Types

```ts
interface AgencyProfile {
  id: string
  name: string
  email: string
  image: string | null
  agencyName: string | null
  agencyDescription: string | null
  agencyPhone: string | null
  agencyAddress: string | null
  agencyWebsite: string | null
  contactPersonName: string | null
  contactPersonPosition: string | null
  agencyRegistrationNumber: string | null
  bio: string | null
  foundedYear: number | null
  licenseNumber: string | null
  agencyType: string | null
}

type AgencyProfileUpdate = Partial<Omit<AgencyProfile, "id" | "name" | "email" | "image">>

interface ScholarshipStats {
  total: number
  draft: number
  published: number
  closed: number
  expired: number
  totalApplications: number
}

interface AgencyScholarshipFilters {
  page?: number
  limit?: number
  status?: "draft" | "published" | "closed" | "expired"
}

interface AgencyApplicationFilters {
  page?: number
  limit?: number
  status?: "pending" | "under_review" | "accepted" | "rejected" | "waitlisted"
}
```

### `queries/agency.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const agencyKeys = {
  all: ["agency"] as const,
  profile: () => [...agencyKeys.all, "profile"] as const,
  membership: () => [...agencyKeys.all, "membership"] as const,
}

export const agencyApi = {
  getProfile: (): Promise<AgencyProfile> =>
    axios.get(`${base}/api/agency/profile`, { withCredentials: true }).then(r => r.data),
  updateProfile: (data: AgencyProfileUpdate): Promise<AgencyProfile> =>
    axios.patch(`${base}/api/agency/profile`, data, { withCredentials: true }).then(r => r.data),
}

export const agencyQueries = {
  profile: () =>
    queryOptions({ queryKey: agencyKeys.profile(), queryFn: () => agencyApi.getProfile() }),
  // Returns null on 403/404 so the guard can redirect
  membership: () =>
    queryOptions({
      queryKey: agencyKeys.membership(),
      queryFn: () => agencyApi.getProfile().catch(() => null),
      staleTime: 30_000,
      retry: false,
    }),
}
```

Agency additions to `queries/scholarship.ts` (agency-scoped keys and api calls) are documented in [scholarships.md](./scholarships.md).

### Agency Layout (`routes/agency.tsx`)

#### Auth Guard

```ts
export const Route = createFileRoute("/agency")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient.ensureQueryData(authQueries.session())
    const session = result?.data
    if (!session) throw redirect({ to: "/auth/login" })
    const profile = await context.queryClient.ensureQueryData(agencyQueries.membership())
    if (!profile) throw redirect({ to: "/home" })
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(agencyQueries.profile()),
  component: AgencyLayout,
})
```

The `loader` prefetches the profile so every child page reads from cache without a second request.

#### Shell Structure

```text
bg-[#050d0e]  h-screen  overflow-hidden  relative
  ├── Noise overlay (fixed, inset-0, pointer-events-none, opacity-[0.15], mix-blend-mode: overlay)
  │     → locally bundled SVG noise — NOT an external URL (external URLs blocked by Cloudflare Workers CSP)
  ├── Ambient orb (fixed, bottom-0, right-0, w-96, h-96, radial-gradient emerald, blur-[100px], opacity-20)
  ├── <AgencySidebar profile={profile} /> (fixed, left-0, top-0, h-full, w-64, z-20)
  └── <main> (ml-64, flex-1, h-screen, overflow-y-auto, p-8, relative, z-10)
        <Outlet />
```

### Sidebar (`src/components/layout/agency-sidebar.tsx`)

#### Agency Identity Block

```tsx
const initials = profile.agencyName
  ? profile.agencyName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
  : profile.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
```

64×64 rounded-full with `bg-gradient-to-br from-emerald-500 to-emerald-700` and `shadow-[0_0_20px_rgba(52,211,153,0.3)]`.

#### Nav Items

| Label | Icon | `to` |
| ----- | ---- | ---- |
| Dashboard | `LayoutDashboard` | `/agency/dashboard` |
| Post Scholarship | `PlusCircle` | `/agency/scholarship/create` |
| My Scholarships | `BookOpen` | `/agency/scholarship` |
| Applications | `FileText` | `/agency/scholarship/$id/applications` |
| Blogs | `BookText` | `/agency/blogs` |
| Messages | `MessageSquare` | `/agency/messages` |
| Profile | `Settings` | `/agency/profile` |

Active item: `bg-emerald-500/10 text-emerald-400`. Inactive: `text-white/50 hover:bg-white/5 hover:text-white/80`.

Icons are from `lucide-react`. The `BookText` icon is used for the Blogs nav item — ensure it is imported alongside the other sidebar icons.

#### Active Accent Bar (Motion layoutId)

```tsx
{isActive && (
  <motion.div
    layoutId="sidebar-active-bar"
    className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-emerald-400 shadow-[0_0_8px_#34d399]"
    transition={{ type: "spring", stiffness: 380, damping: 30 }}
  />
)}
```

### Dashboard (`/agency/dashboard`)

```ts
export const Route = createFileRoute("/agency/dashboard")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.agencyStats()),
  component: DashboardPage,
})
```

Five stat cards in a responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`):

| Label | Value | Accent |
| ----- | ----- | ------ |
| Total Scholarships | `stats.total` | emerald |
| Published | `stats.published` | blue |
| Draft | `stats.draft` | amber |
| Closed / Expired | `stats.closed + stats.expired` | rose |
| Total Applications | `stats.totalApplications` | emerald |

`value` is always a `number` — rendered with `toLocaleString()` and animated count-up:

```tsx
function AnimatedCount({ to }: { to: number }) {
  const count = useMotionValue(0)
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString())
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (inView) animate(count, to, { duration: 1.2, ease: "easeOut" })
  }, [inView, to])

  return <motion.span ref={ref}>{rounded}</motion.span>
}
```

### Profile (`/agency/profile`)

Profile was prefetched by the layout loader — no duplicate fetch needed.

```ts
const profile = useSuspenseQuery(agencyQueries.profile()).data
```

Two-column form layout with sections: **Agency Identity** (name, type, founded year, registration number, license number), **Contact & Location** (contact person, phone, address, website), **About** (description, bio textareas).

Update mutation:

```ts
const updateMutation = useMutation({
  mutationFn: (data: AgencyProfileUpdate) => agencyApi.updateProfile(data),
  onSuccess: (updated) => {
    queryClient.setQueryData(agencyKeys.profile(), updated)
    queryClient.setQueryData(agencyKeys.membership(), updated)
    toast.success("Profile saved.")
  },
})
```

### Scholarship Management

#### My Scholarships (`/agency/scholarship`)

Filter tabs: All · Draft · Published · Closed · Expired. Filters update URL search params.

Per-row status badge colors:

| Status | Colors |
| ------ | ------ |
| draft | `bg-amber-500/10 text-amber-500 border-amber-500/20` |
| published | `bg-emerald-500/10 text-emerald-500 border-emerald-500/20` |
| closed | `bg-zinc-500/10 text-zinc-400 border-zinc-500/20` |
| expired | `bg-red-500/10 text-red-400 border-red-500/20` |

Per-row action buttons by status:

| Status | Actions |
| ------ | ------- |
| draft | Edit · Publish · Delete |
| published | Edit · Close · View Applications |
| closed | View Applications *(read-only)* |
| expired | View Applications *(read-only)* |

Delete is draft-only and requires an `AlertDialog` confirmation before calling `scholarshipApi.agencyDelete`.

#### Create Scholarship (`/agency/scholarship/create`)

Three-section card: **Basic Info** (title, description), **Details** (country, field of study, degree level, deadline, amount, currency), **Eligibility & Requirements** (eligibility criteria, requirements, max applicants).

Footer: "Save as Draft" button + "Publish immediately" toggle checkbox + cancel link.

Always creates as `draft`. If "Publish immediately" is toggled, runs publish after create:

```ts
const createMutation = useMutation({
  mutationFn: async (data: CreateScholarshipInput) => {
    const created = await scholarshipApi.agencyCreate(data)
    if (publishOnCreate) await scholarshipApi.agencyPublish(created.id)
    return created
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all })
    toast.success(publishOnCreate ? "Scholarship published." : "Draft saved.")
    router.navigate({ to: "/agency/scholarship" })
  },
})
```

**Two-step failure note:** if create succeeds but publish fails, show: "Scholarship saved as draft — you can publish it from My Scholarships."

#### Edit Scholarship (`/agency/scholarship/$id`)

Same form as create, pre-populated from loader data. Cannot update `closed` or `expired` scholarships — form is disabled with a banner:

```tsx
{["closed", "expired"].includes(scholarship.status) && (
  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-400">
    This scholarship is {scholarship.status} and cannot be edited.
  </div>
)}
```

### Application Review (`/agency/scholarship/$id/applications`)

Filter tabs: All · Pending · Under Review · Accepted · Rejected · Waitlisted.

Action buttons by current status:

| Current status | Available actions |
| -------------- | ----------------- |
| pending | Move to Under Review · Accept · Reject · Waitlist |
| under_review | Accept · Reject · Waitlist |
| accepted | *(locked)* |
| rejected | *(locked)* |
| waitlisted | Accept · Reject |

"Accept" and "Reject" open a notes dialog before confirming. Notes are optional for accept, required for reject.

**Student identity:** only `studentUserId` is stored — no `studentName`. Display truncated userId (e.g. `tz4k8…a9m3`) until a user detail endpoint is added.

### Animation Plan

#### Sidebar — entrance

```tsx
<motion.aside initial={{ x: -256, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
  transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}>
```

Active accent bar uses `layoutId="sidebar-active-bar"` — spring-slides between nav items on route change.

#### Dashboard — stat card stagger + count-up

```tsx
{cards.map((card, i) => (
  <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.07, duration: 0.35 }}>
    <StatCard {...card} />
  </motion.div>
))}
```

#### Scholarship list — stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

<motion.div variants={container} initial="hidden" animate="show">
  {scholarships.map((s) => (
    <motion.div key={s.id} variants={item}><ScholarshipRow scholarship={s} /></motion.div>
  ))}
</motion.div>
```

#### Review dialog — spring mount

```tsx
<motion.div initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 320, damping: 26 }}>
```

---

## Backend Contract Reference

### Agency API Endpoints

| Endpoint | Method | Auth | Description |
| -------- | ------ | ---- | ----------- |
| `GET /api/agency` | GET | requireAuth + org member | Get agency profile |
| `PUT /api/agency` | PUT | requireAuth + `agency.update` | Update agency profile |
| `GET /api/agency/members` | GET | requireAuth + `team.invite` | List org members |
| `POST /api/agency/invite` | POST | requireAuth + `team.invite` | Invite moderator by email |
| `DELETE /api/agency/members/:memberId` | DELETE | requireAuth + `team.remove` | Remove a moderator |

### Scholarship CRUD Endpoints (require `requireApprovedAgency` + `scholarship.*` permission)

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `POST /api/scholarships` | POST | Create (always starts as `draft`) |
| `GET /api/scholarships/agency` | GET | List agency's scholarships (all statuses) |
| `GET /api/scholarships/agency/:id` | GET | Single scholarship with steps |
| `PUT /api/scholarships/:id` | PUT | Update scholarship + steps (blocked for `closed`) |
| `POST /api/scholarships/:id/publish` | POST | `draft` → `published` |
| `POST /api/scholarships/:id/close` | POST | `published` → `closed` |
| `DELETE /api/scholarships/:id` | DELETE | Soft-delete (only `draft`) |

**Scholarship status state machine:**

```text
draft ──publish──► published ──close──► closed  (terminal)
  │
  └──delete──► (soft-deleted, deletedAt set)
```

### Application Review Endpoints (require `requireApprovedAgency` + `scholarshipApplication.*` permission)

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `GET /api/agency/applications` | GET | List all applications for this agency |
| `GET /api/agency/applications/:id` | GET | Single application with step progress |
| `PATCH /api/agency/applications/:id/steps/:stepId/review` | PATCH | Review one step |
| `PATCH /api/agency/applications/:id/reject` | PATCH | Bulk-reject entire application |

**Application status state machine:**

```text
pending ──start_review──► in_review ──approve all steps──► accepted  (terminal)
                                    └──reject──► rejected             (terminal)
```

**Step status state machine:**

```text
pending → in_review → approved   (terminal)
                   ↘ awaiting_document → in_review (after student uploads)
                   ↘ rejected           (terminal)
```

---

## Known Gaps

1. **No agency profile endpoints.** `GET /api/agency/profile` and `PATCH /api/agency/profile` do not exist. An agency profile sub-module needs to be added before the Profile page can function.
2. **No dashboard stats endpoint.** `GET /api/scholarships/stats` does not exist. The scholarship service has no stats function. Dashboard counts must be computed client-side from the list response or a dedicated stats endpoint must be added.
3. **Pending-approval state routing.** After agency onboarding completes, `status: 'pending'` until admin approves. The `/agency/dashboard` must detect this and render an "Under Review" screen instead of the real dashboard. The layout guard currently redirects unapproved agencies to `/home` rather than letting them land on `/agency/dashboard` — this must be fixed so pending agencies can see their submission status. Fix: remove the approval check from the layout guard; add it inside the dashboard component instead, rendering the "Under Review" screen when `agency.status !== 'approved'`.
4. **Blog system not implemented.** The blog API module (`src/app/agency-blogs/`, `src/app/blogs/`), Drizzle schema (`blogs` table), and all frontend routes (`/agency/blogs/*`, `/blogs`, `/blogs/$slug`) are pending. Full spec in [blogs.md](./blogs.md).
5. **Admin module not implemented.** Agency approval/rejection (`POST /api/admin/agencies/:id/approve|reject`) and the full admin panel are pending. Full spec in [admin.md](./admin.md).
