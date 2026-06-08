# Agency

All agency pages live under `/agency/*` and share a persistent sidebar shell. This doc covers the layout wrapper, sidebar, dashboard, profile, scholarship CRUD, and the application review panel.

---

## Route Map

| URL | Component | Purpose |
| --- | --------- | ------- |
| *(layout)* | `routes/agency.tsx` | Auth guard, shell, sidebar |
| `/agency/dashboard` | `DashboardPage` | Stats overview |
| `/agency/profile` | `AgencyProfilePage` | Edit agency profile |
| `/agency/scholarship` | `AgencyScholarshipsPage` | List all agency scholarships |
| `/agency/scholarship/create` | `CreateScholarshipPage` | Create a new scholarship |
| `/agency/scholarship/$id` | `EditScholarshipPage` | Edit existing scholarship |
| `/agency/scholarship/$id/applications` | `ScholarshipApplicationsPage` | Review applications for one scholarship |
| `/agency/messages` | *(in [chat.md](./chat.md))* | Messaging — out of scope here |

---

## TypeScript Types

```ts
// Returned by GET /api/agency/profile
interface AgencyProfile {
  id: string              // user.id
  name: string            // user.name (auth)
  email: string           // user.email (auth)
  image: string | null    // user.image (auth)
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

// Payload for PATCH /api/agency/profile
// All fields optional — only send fields being changed
type AgencyProfileUpdate = Partial<Omit<AgencyProfile, "id" | "name" | "email" | "image">>

// Returned by GET /api/scholarship/stats
interface ScholarshipStats {
  total: number
  draft: number
  published: number
  closed: number
  expired: number
  totalApplications: number
}

type ScholarshipStatus = "draft" | "published" | "closed" | "expired"
type ApplicationStatus = "pending" | "under_review" | "accepted" | "rejected" | "waitlisted"

interface AgencyScholarship {
  id: string
  agencyUserId: string
  title: string
  description: string
  country: string | null
  fieldOfStudy: string | null
  degreeLevel: string | null
  amount: number | null
  currency: string | null
  deadline: string | null
  eligibilityCriteria: string | null
  requirements: string | null
  maxApplicants: number | null
  currentApplicants: number
  status: ScholarshipStatus
  createdAt: string
  updatedAt: string
}

// Shape returned by GET /api/scholarship/:id (includes applicationCount)
interface AgencyScholarshipDetail {
  scholarship: AgencyScholarship
  applicationCount: number
}

// Shape returned by GET /api/scholarship/:id/applications
interface AgencyApplication {
  id: string
  scholarshipId: string
  studentUserId: string
  agencyUserId: string
  status: ApplicationStatus
  documentsUrl: string | null
  notes: string | null
  reviewedAt: string | null
  reviewedBy: string | null
  createdAt: string
  updatedAt: string
}

interface AgencyScholarshipFilters {
  page?: number
  limit?: number
  status?: ScholarshipStatus
}

interface AgencyApplicationFilters {
  page?: number
  limit?: number
  status?: ApplicationStatus
}
```

---

## `queries/agency.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type { AgencyProfile, AgencyProfileUpdate } from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const agencyKeys = {
  all: ["agency"] as const,
  profile: () => [...agencyKeys.all, "profile"] as const,
  membership: () => [...agencyKeys.all, "membership"] as const,
}

export const agencyApi = {
  getProfile: (): Promise<AgencyProfile> =>
    axios
      .get(`${base}/api/agency/profile`, { withCredentials: true })
      .then((r) => r.data),
  updateProfile: (data: AgencyProfileUpdate): Promise<AgencyProfile> =>
    axios
      .patch(`${base}/api/agency/profile`, data, { withCredentials: true })
      .then((r) => r.data),
}

export const agencyQueries = {
  profile: () =>
    queryOptions({
      queryKey: agencyKeys.profile(),
      queryFn: () => agencyApi.getProfile(),
    }),
  // Used in beforeLoad — returns null on 403/404 so the guard can redirect
  membership: () =>
    queryOptions({
      queryKey: agencyKeys.membership(),
      queryFn: () => agencyApi.getProfile().catch(() => null),
      staleTime: 30_000,
      retry: false,
    }),
}
```

## Agency additions to `queries/scholarship.ts`

These additions extend the student-facing `queries/scholarship.ts` defined in [scholarships.md](./scholarships.md). Agency keys live under a nested `agency` namespace to avoid cache collisions with student-facing keys.

```ts
// Add to scholarshipKeys:
export const scholarshipKeys = {
  // ... existing student keys ...
  agency: {
    all: ["scholarship", "agency"] as const,
    stats: () => [...scholarshipKeys.agency.all, "stats"] as const,
    list: (filters?: AgencyScholarshipFilters) =>
      [...scholarshipKeys.agency.all, "list", filters] as const,
    detail: (id: string) =>
      [...scholarshipKeys.agency.all, "detail", id] as const,
    applications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
      [...scholarshipKeys.agency.all, "applications", scholarshipId, filters] as const,
    application: (scholarshipId: string, appId: string) =>
      [...scholarshipKeys.agency.all, "application", scholarshipId, appId] as const,
  },
}

// Add to scholarshipApi:
export const scholarshipApi = {
  // ... existing student api ...

  // Agency CRUD
  agencyStats: (): Promise<ScholarshipStats> =>
    axios.get(`${base}/api/scholarship/stats`, { withCredentials: true }).then((r) => r.data),

  agencyList: (filters?: AgencyScholarshipFilters) =>
    axios
      .get(`${base}/api/scholarship`, { params: filters, withCredentials: true })
      .then((r) => r.data) as Promise<{ data: AgencyScholarship[]; meta: PaginationMeta }>,

  agencyCreate: (data: CreateScholarshipInput) =>
    axios
      .post(`${base}/api/scholarship`, data, { withCredentials: true })
      .then((r) => r.data) as Promise<AgencyScholarship>,

  agencyGet: (id: string) =>
    axios
      .get(`${base}/api/scholarship/${id}`, { withCredentials: true })
      .then((r) => r.data) as Promise<AgencyScholarshipDetail>,

  agencyUpdate: (id: string, data: UpdateScholarshipInput) =>
    axios
      .patch(`${base}/api/scholarship/${id}`, data, { withCredentials: true })
      .then((r) => r.data) as Promise<AgencyScholarship>,

  agencyPublish: (id: string) =>
    axios
      .patch(`${base}/api/scholarship/${id}/publish`, {}, { withCredentials: true })
      .then((r) => r.data) as Promise<AgencyScholarship>,

  agencyClose: (id: string) =>
    axios
      .patch(`${base}/api/scholarship/${id}/close`, {}, { withCredentials: true })
      .then((r) => r.data) as Promise<AgencyScholarship>,

  agencyDelete: (id: string) =>
    axios
      .delete(`${base}/api/scholarship/${id}`, { withCredentials: true })
      .then((r) => r.data),

  // Agency application review
  listApplications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
    axios
      .get(`${base}/api/scholarship/${scholarshipId}/applications`, {
        params: filters,
        withCredentials: true,
      })
      .then((r) => r.data) as Promise<{ data: AgencyApplication[]; meta: PaginationMeta }>,

  getApplication: (scholarshipId: string, appId: string) =>
    axios
      .get(`${base}/api/scholarship/${scholarshipId}/applications/${appId}`, {
        withCredentials: true,
      })
      .then((r) => r.data) as Promise<AgencyApplication>,

  reviewApplication: (
    scholarshipId: string,
    appId: string,
    data: { status: ApplicationStatus; notes?: string | null },
  ) =>
    axios
      .patch(`${base}/api/scholarship/${scholarshipId}/applications/${appId}`, data, {
        withCredentials: true,
      })
      .then((r) => r.data) as Promise<AgencyApplication>,
}

// Add to scholarshipQueries:
export const scholarshipQueries = {
  // ... existing student queries ...
  agencyStats: () =>
    queryOptions({
      queryKey: scholarshipKeys.agency.stats(),
      queryFn: () => scholarshipApi.agencyStats(),
    }),
  agencyList: (filters?: AgencyScholarshipFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.agency.list(filters),
      queryFn: () => scholarshipApi.agencyList(filters),
    }),
  agencyDetail: (id: string) =>
    queryOptions({
      queryKey: scholarshipKeys.agency.detail(id),
      queryFn: () => scholarshipApi.agencyGet(id),
    }),
  agencyApplications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.agency.applications(scholarshipId, filters),
      queryFn: () => scholarshipApi.listApplications(scholarshipId, filters),
    }),
}
```

---

## Agency Layout (`routes/agency.tsx`)

### Auth Guard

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

The `loader` prefetches the profile so every child page can read it from cache without a second request.

### Shell Structure

```text
bg-[#050d0e]  h-screen  overflow-hidden  relative
  ├── Noise overlay (fixed, inset-0, pointer-events-none, opacity-[0.15], mix-blend-mode: overlay)
  │     → locally bundled SVG noise, NOT an external URL
  ├── Ambient orb (fixed, bottom-0, right-0, w-96, h-96, radial-gradient emerald, blur-[100px], opacity-20)
  ├── <AgencySidebar profile={profile} /> (fixed, left-0, top-0, h-full, w-64, z-20)
  └── <main> (ml-64, flex-1, h-screen, overflow-y-auto, p-8, relative, z-10)
        <Outlet />
```

The noise overlay must be a locally bundled asset (`public/noise.svg` or inlined as a CSS `background-image`). Never load it from `transparenttextures.com` — external URLs are blocked by CSP in Cloudflare Workers deployments.

---

## Sidebar (`src/components/layout/agency-sidebar.tsx`)

### Props

```ts
interface AgencySidebarProps {
  profile: AgencyProfile
}
```

The unread message count is not passed as a prop. The sidebar reads it from the messages query cache directly (see [chat.md](./chat.md) for the messages query). If the query is not cached yet, badge is hidden.

### Agency Identity Block

```tsx
// Initials derivation
const initials = profile.agencyName
  ? profile.agencyName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
  : profile.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
```

64×64 rounded-full div with `bg-gradient-to-br from-emerald-500 to-emerald-700` and `shadow-[0_0_20px_rgba(52,211,153,0.3)]`. Agency name (`profile.agencyName ?? profile.name`) below in semibold.

### Nav Items

| Label | Icon | `to` | Match |
| ----- | ---- | ---- | ----- |
| Dashboard | `LayoutDashboard` | `/agency/dashboard` | exact |
| Post Scholarship | `PlusCircle` | `/agency/scholarship/create` | prefix |
| My Scholarships | `BookOpen` | `/agency/scholarship` | exact |
| Applications | `FileText` | `/agency/scholarship/$id/applications` | prefix on `/agency/scholarship/` + `/applications` |
| Messages | `MessageSquare` | `/agency/messages` | prefix |
| Profile | `Settings` | `/agency/profile` | prefix |

Use TanStack Router's `useRouterState().location.pathname` for active detection. "Applications" is active when the pathname includes `/applications`.

Active item: `bg-emerald-500/10 text-emerald-400`. Inactive: `text-white/50 hover:bg-white/5 hover:text-white/80`.

### Active Accent Bar (Motion layoutId)

```tsx
import { motion } from "motion/react"

// Inside each nav item
{isActive && (
  <motion.div
    layoutId="sidebar-active-bar"
    className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-emerald-400 shadow-[0_0_8px_#34d399]"
    transition={{ type: "spring", stiffness: 380, damping: 30 }}
  />
)}
```

### Logout

```tsx
async function handleSignOut() {
  await authClient.signOut()
  router.navigate({ to: "/" })
}
```

Bottom of sidebar, above a `border-t border-white/10`. Uses `LogOut` icon from `lucide-react`.

---

## Dashboard (`/agency/dashboard`)

### Dashboard Route

```ts
// src/routes/agency/dashboard.tsx
export const Route = createFileRoute("/agency/dashboard")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.agencyStats()),
  component: DashboardPage,
})
```

### Stat Cards

Five cards in a responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`):

| Label | Value | Accent |
| ----- | ----- | ------ |
| Total Scholarships | `stats.total` | emerald |
| Published | `stats.published` | blue |
| Draft | `stats.draft` | amber |
| Closed / Expired | `stats.closed + stats.expired` | rose |
| Total Applications | `stats.totalApplications` | emerald |

`StatCard` props interface:

```ts
interface StatCardProps {
  label: string
  value: number
  icon: LucideIcon
  accent?: "emerald" | "blue" | "amber" | "rose"
  subtext?: string
}
```

`value` is always a `number` — not a pre-formatted string. The card renders it with `toLocaleString()` internally and animates the count-up.

### Count-up Animation

```tsx
import { useMotionValue, useTransform, animate, useInView } from "motion/react"
import { useRef, useEffect } from "react"

function AnimatedCount({ to }: { to: number }) {
  const count = useMotionValue(0)
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString())
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (inView) {
      animate(count, to, { duration: 1.2, ease: "easeOut" })
    }
  }, [inView, to])

  return <motion.span ref={ref}>{rounded}</motion.span>
}
```

### Pending-approval State

When the agency hasn't been approved yet (no `agencyProfile` row — profile endpoint returns 404), the dashboard shows a centered card instead of stats:

```text
┌────────────────────────────────────────────┐
│  ⏳ Application Under Review               │
│                                            │
│  Your agency account is being reviewed.   │
│  You'll be notified once approved.         │
│                                            │
│  [Contact Support]                         │
└────────────────────────────────────────────┘
```

This state is detected by the `beforeLoad` membership check returning null — but since the membership check redirects to `/home`, this state is actually handled before the layout renders. The agency dashboard only renders if the user has a profile row. Document this as a known gap (see Known Gaps).

---

## Profile (`/agency/profile`)

### Profile Route

```ts
// src/routes/agency/profile.tsx
export const Route = createFileRoute("/agency/profile")({
  // Profile was already prefetched by the layout loader — no duplicate fetch needed
  component: AgencyProfilePage,
})
```

Read from layout loader cache:

```ts
const profile = useSuspenseQuery(agencyQueries.profile()).data
```

### Form Schema

```ts
import { z } from "zod"

const profileSchema = z.object({
  agencyName: z.string().min(1, "Agency name is required"),
  agencyDescription: z.string().nullable().optional(),
  agencyPhone: z.string().nullable().optional(),
  agencyAddress: z.string().nullable().optional(),
  agencyWebsite: z
    .string()
    .url("Enter a valid URL")
    .nullable()
    .optional()
    .or(z.literal("")),
  contactPersonName: z.string().nullable().optional(),
  contactPersonPosition: z.string().nullable().optional(),
  agencyRegistrationNumber: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  foundedYear: z.coerce
    .number()
    .int()
    .min(1800)
    .max(new Date().getFullYear())
    .nullable()
    .optional(),
  licenseNumber: z.string().nullable().optional(),
  agencyType: z.string().nullable().optional(),
})
```

### TanStack Form

```tsx
const form = useForm({
  defaultValues: {
    agencyName:              profile.agencyName ?? "",
    agencyDescription:       profile.agencyDescription ?? "",
    agencyPhone:             profile.agencyPhone ?? "",
    agencyAddress:           profile.agencyAddress ?? "",
    agencyWebsite:           profile.agencyWebsite ?? "",
    contactPersonName:       profile.contactPersonName ?? "",
    contactPersonPosition:   profile.contactPersonPosition ?? "",
    agencyRegistrationNumber: profile.agencyRegistrationNumber ?? "",
    bio:                     profile.bio ?? "",
    foundedYear:             profile.foundedYear ?? null,
    licenseNumber:           profile.licenseNumber ?? null,
    agencyType:              profile.agencyType ?? "",
  },
  validators: { onSubmit: profileSchema },
  onSubmit: async ({ value }) => {
    await updateMutation.mutateAsync(value)
  },
})
```

### Update Mutation

```ts
const updateMutation = useMutation({
  mutationFn: (data: AgencyProfileUpdate) => agencyApi.updateProfile(data),
  onSuccess: (updated) => {
    queryClient.setQueryData(agencyKeys.profile(), updated)
    queryClient.setQueryData(agencyKeys.membership(), updated)
    toast.success("Profile saved.")
  },
  onError: (err) => {
    toast.error(err instanceof Error ? err.message : "Something went wrong")
  },
})
```

### Form Layout

Two-column card layout. Section headers separate the field groups:

#### Agency Identity

- Agency Name (required)
- Agency Type
- Founded Year
- Registration Number
- License Number

#### Contact & Location

- Contact Person Name
- Contact Person Position
- Phone
- Address
- Website

#### About

- Description (textarea)
- Bio (textarea)

### Submit Button States

```tsx
<AnimatePresence mode="wait">
  {form.state.isSubmitting ? (
    <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Loader2 className="size-4 animate-spin" /> Saving…
    </motion.span>
  ) : (
    <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Save className="size-4" /> Save Changes
    </motion.span>
  )}
</AnimatePresence>
```

No separate `saveSuccess` state — use `toast.success()` instead.

---

## Scholarship Management

### My Scholarships (`/agency/scholarship`)

#### List Route

```ts
// src/routes/agency/scholarship/scholarships.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { z } from "zod"

const filtersSchema = z.object({
  status: z.enum(["draft", "published", "closed", "expired"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
})

export const Route = createFileRoute("/agency/scholarship/scholarships")({
  validateSearch: (search) => {
    const parsed = filtersSchema.safeParse(search)
    return parsed.success ? parsed.data : {}
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.agencyList(deps)),
  component: AgencyScholarshipsPage,
})
```

#### Layout

```text
┌─────────────────────────────────────────────────────────────────┐
│  My Scholarships                        [+ Post Scholarship]    │
│                                                                 │
│  [All] [Draft] [Published] [Closed] [Expired]                  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  [Status badge]  Title                                   │  │
│  │  Country · Field · Degree · Deadline                     │  │
│  │  N applicants (max M)      [Edit] [Publish/Close/Delete] │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ...                                                            │
└─────────────────────────────────────────────────────────────────┘
```

Status badge variants:

| Status | Colors |
| ------ | ------ |
| draft | `bg-amber-500/10 text-amber-500 border-amber-500/20` |
| published | `bg-emerald-500/10 text-emerald-500 border-emerald-500/20` |
| closed | `bg-zinc-500/10 text-zinc-400 border-zinc-500/20` |
| expired | `bg-red-500/10 text-red-400 border-red-500/20` |

**Per-row action buttons** — conditionally rendered based on status:

| Status | Actions |
| ------ | ------- |
| draft | Edit · Publish · Delete |
| published | Edit · Close · View Applications |
| closed | View Applications *(read-only)* |
| expired | View Applications *(read-only)* |

"Edit" navigates to `/agency/scholarship/$id`. "View Applications" navigates to `/agency/scholarship/$id/applications`.

**Publish mutation:**

```ts
const publishMutation = useMutation({
  mutationFn: (id: string) => scholarshipApi.agencyPublish(id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all })
    toast.success("Scholarship published.")
  },
  onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to publish"),
})
```

**Close mutation:** same pattern with `scholarshipApi.agencyClose`.

**Delete mutation:** only for `draft` status. Show a shadcn `AlertDialog` confirmation before calling `scholarshipApi.agencyDelete`:

```ts
const deleteMutation = useMutation({
  mutationFn: (id: string) => scholarshipApi.agencyDelete(id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all })
    toast.success("Draft deleted.")
  },
})
```

### Create Scholarship (`/agency/scholarship/create`)

#### Create Route

```ts
// src/routes/agency/scholarship/create.tsx
export const Route = createFileRoute("/agency/scholarship/create")({
  component: CreateScholarshipPage,
})
```

#### Create Form Schema

```ts
const createScholarshipSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  country: z.string().nullable().optional(),
  fieldOfStudy: z.string().nullable().optional(),
  degreeLevel: z.string().nullable().optional(),
  amount: z.coerce.number().positive().nullable().optional(),
  currency: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),         // ISO date string
  eligibilityCriteria: z.string().nullable().optional(),
  requirements: z.string().nullable().optional(),
  maxApplicants: z.coerce.number().int().positive().nullable().optional(),
})
```

#### Create Form

```tsx
const form = useForm({
  defaultValues: {
    title: "",
    description: "",
    country: "",
    fieldOfStudy: "",
    degreeLevel: "",
    amount: null,
    currency: "USD",
    deadline: null,
    eligibilityCriteria: "",
    requirements: "",
    maxApplicants: null,
  },
  validators: { onSubmit: createScholarshipSchema },
  onSubmit: async ({ value }) => {
    await createMutation.mutateAsync(value)
  },
})
```

#### Create Mutation

Always creates as `draft`. If the user toggled a "Publish immediately" checkbox, run publish after:

```ts
const [publishOnCreate, setPublishOnCreate] = useState(false)

const createMutation = useMutation({
  mutationFn: async (data: CreateScholarshipInput) => {
    const created = await scholarshipApi.agencyCreate(data)
    if (publishOnCreate) {
      await scholarshipApi.agencyPublish(created.id)
    }
    return created
  },
  onSuccess: (scholarship) => {
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all })
    toast.success(publishOnCreate ? "Scholarship published." : "Draft saved.")
    router.navigate({ to: "/agency/scholarship" })
  },
  onError: (err) => toast.error(err instanceof Error ? err.message : "Something went wrong"),
})
```

**Two-step failure note:** if create succeeds but publish fails, a draft is left behind. The error message should say: "Scholarship saved as draft — you can publish it from My Scholarships."

#### Create Form Layout

Three-section card stack:

**Basic Info** — Title, Description (textarea)

**Details** — Country, Field of Study, Degree Level, Deadline (date input), Amount, Currency (select: USD / EUR / BDT / GBP / AUD)

**Eligibility & Requirements** — Eligibility Criteria (textarea), Requirements (textarea), Max Applicants

Footer: "Save as Draft" button + "Publish immediately" toggle checkbox + cancel link.

### Edit Scholarship (`/agency/scholarship/$id`)

#### Edit Route

```ts
// src/routes/agency/scholarship/$id.tsx
export const Route = createFileRoute("/agency/scholarship/$id")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.agencyDetail(params.id)),
  component: EditScholarshipPage,
})
```

#### Edit Mutation

Same form as create but pre-populated from `loaderData.scholarship`. Only fields that changed should be sent (TanStack Form tracks dirty state):

```ts
const updateMutation = useMutation({
  mutationFn: (data: UpdateScholarshipInput) =>
    scholarshipApi.agencyUpdate(params.id, data),
  onSuccess: (updated) => {
    queryClient.setQueryData(scholarshipKeys.agency.detail(params.id), {
      scholarship: updated,
      applicationCount: loaderData.applicationCount,
    })
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.list() })
    toast.success("Scholarship updated.")
  },
})
```

Cannot update `closed` or `expired` scholarships — the form is disabled and a banner explains why:

```tsx
{["closed", "expired"].includes(scholarship.status) && (
  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-400">
    This scholarship is {scholarship.status} and cannot be edited.
  </div>
)}
```

---

## Application Review (`/agency/scholarship/$id/applications`)

### Applications Route

```ts
// src/routes/agency/scholarship/$id/applications.tsx (or applications.tsx nested under $id)
// TanStack Router file: routes/agency/scholarship_/$id/applications.tsx
// This creates the URL /agency/scholarship/:id/applications

import { z } from "zod"

const filtersSchema = z.object({
  status: z
    .enum(["pending", "under_review", "accepted", "rejected", "waitlisted"])
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
})

export const Route = createFileRoute("/agency/scholarship/$id/applications")({
  validateSearch: (search) => {
    const parsed = filtersSchema.safeParse(search)
    return parsed.success ? parsed.data : {}
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(scholarshipQueries.agencyDetail(params.id)),
      context.queryClient.ensureQueryData(
        scholarshipQueries.agencyApplications(params.id, deps),
      ),
    ]),
  component: ScholarshipApplicationsPage,
})
```

### Applications Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ← [Scholarship title]                                               │
│                                                                      │
│  [All] [Pending] [Under Review] [Accepted] [Rejected] [Waitlisted]  │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  Student: [studentUserId truncated]   [Status badge]         │   │
│  │  Documents: [link] or "None"   Applied: [date]               │   │
│  │          [Move to Under Review] [Accept] [Reject] [Waitlist] │   │
│  └──────────────────────────────────────────────────────────────┘   │
│  ...                                                                  │
└──────────────────────────────────────────────────────────────────────┘
```

**Student identity:** the `agencyApplications` table only stores `studentUserId` — no `studentName` or `studentEmail`. Display the truncated `studentUserId` (e.g. `tz4k8…a9m3`) until a user detail endpoint is added.

**Action buttons** — rendered based on current status:

| Current status | Available actions |
| -------------- | ----------------- |
| pending | Move to Under Review · Accept · Reject · Waitlist |
| under_review | Accept · Reject · Waitlist |
| accepted | *(locked — no actions)* |
| rejected | *(locked — no actions)* |
| waitlisted | Accept · Reject |

Once `accepted` or `rejected` the backend throws 400 — the UI must hide action buttons for those states.

### Review Mutation

```ts
const reviewMutation = useMutation({
  mutationFn: ({
    appId,
    status,
    notes,
  }: {
    appId: string
    status: ApplicationStatus
    notes?: string | null
  }) => scholarshipApi.reviewApplication(params.id, appId, { status, notes }),
  onSuccess: () => {
    queryClient.invalidateQueries({
      queryKey: scholarshipKeys.agency.applications(params.id),
    })
    toast.success("Application updated.")
  },
  onError: (err) => toast.error(err instanceof Error ? err.message : "Something went wrong"),
})
```

### Review Notes Dialog

When "Accept" or "Reject" is clicked, open a shadcn `Dialog` with an optional notes textarea before confirming:

```tsx
const notesSchema = z.object({
  notes: z.string().nullable().optional(),
})

// In dialog:
const form = useForm({
  defaultValues: { notes: "" },
  validators: { onSubmit: notesSchema },
  onSubmit: async ({ value }) => {
    await reviewMutation.mutateAsync({
      appId: selectedApp.id,
      status: pendingAction,   // "accepted" | "rejected" | "waitlisted" | "under_review"
      notes: value.notes || null,
    })
    setDialogOpen(false)
  },
})
```

---

## Animation Plan

### Sidebar — entrance

```tsx
<motion.aside
  initial={{ x: -256, opacity: 0 }}
  animate={{ x: 0, opacity: 1 }}
  transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
>
```

Active accent bar uses `layoutId="sidebar-active-bar"` (shown above) — it spring-slides between nav items on route change.

### Dashboard — stat card stagger + count-up

```tsx
{cards.map((card, i) => (
  <motion.div
    key={card.label}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: i * 0.07, duration: 0.35 }}
  >
    <StatCard {...card} />
  </motion.div>
))}
```

`StatCard` uses `<AnimatedCount to={value} />` (defined above) for each numeric value.

### Scholarship list — stagger entrance

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

<motion.div variants={container} initial="hidden" animate="show">
  {scholarships.map((s) => (
    <motion.div key={s.id} variants={item}>
      <ScholarshipRow scholarship={s} />
    </motion.div>
  ))}
</motion.div>
```

### Profile — section entrance

```tsx
// Identity header card
<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.38 }}>

// Edit form
<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.38 }}>
```

### Review dialog — spring mount

```tsx
// Inside Dialog.Content
<motion.div
  initial={{ opacity: 0, scale: 0.95, y: 16 }}
  animate={{ opacity: 1, scale: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 320, damping: 26 }}
>
  {/* dialog content */}
</motion.div>
```

---

## Backend Contract Reference

### Scholarship CRUD endpoints (all require `requireApprovedAgency` + `scholarship.*` permission)

Mounted at `/api/scholarships`.

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `/api/scholarships` | `POST` | Create scholarship (always starts as `draft`). Body includes optional `steps[]`. |
| `/api/scholarships/agency` | `GET` | List agency's scholarships (paginated, optional `status` filter) |
| `/api/scholarships/agency/:id` | `GET` | Get single scholarship with steps |
| `/api/scholarships/:id` | `PUT` | Update scholarship + steps (blocked for `closed`) |
| `/api/scholarships/:id/publish` | `POST` | Promote `draft` → `published` |
| `/api/scholarships/:id/close` | `POST` | Promote `published` → `closed` |
| `/api/scholarships/:id` | `DELETE` | Soft-delete (only `draft`) |

### Application review endpoints (all require `requireApprovedAgency` + `scholarshipApplication.*` permission)

Mounted at `/api/agency`.

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `/api/agency/applications` | `GET` | List all applications for this agency (paginated; optional `scholarshipId` + `status` filter) |
| `/api/agency/applications/:id` | `GET` | Get single application with full student info + step progress |
| `/api/agency/applications/:id/steps/:stepId/review` | `PATCH` | Review one step — sets step `status` + optional `reviewerNote` |
| `/api/agency/applications/:id/reject` | `PATCH` | Bulk-reject application — sets application `status: 'rejected'` + `rejectionReason` |

**Scholarship status state machine:**

```text
draft ──publish──► published ──close──► closed  (terminal)
  │
  └──delete──► (soft-deleted, deletedAt set)
```

`expired` does not exist in the DB enum. The `scholarshipStatusEnum` is `draft | published | closed` only.

**Application status state machine:**

```text
pending ──agency starts review──► in_review ──all steps approved──► accepted  (terminal)
                                             └──reject──► rejected             (terminal)
```

**Step status state machine:**

```text
pending → in_review → approved   (terminal)
                   ↘ awaiting_document → in_review (after student uploads)
                   ↘ rejected           (terminal)
```

---

## Known Backend Gaps

**1. No agency profile endpoints.**
`GET /api/agency/profile` and `PATCH /api/agency/profile` do not exist. The `agencyRouter` only handles admin-side verification (list pending, approve, reject) and application review. An agency profile sub-module needs to be added before the Profile page can function.

**2. No dashboard stats endpoint.**
`GET /api/scholarships/stats` does not exist. The scholarship service has no stats function. The dashboard counts (`total`, `draft`, `published`, `closed`, `totalApplications`) must be computed client-side from the list response or a dedicated stats endpoint must be added.
