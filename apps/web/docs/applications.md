# Applications

Student-facing application lifecycle: tracker page, application detail, and withdrawal. The apply flow (posting `POST /api/scholarships/:id/apply`) lives in [scholarships.md](./scholarships.md) because it is triggered from the scholarship detail page.

---

## TypeScript Types

Derived from the `getMyApplications` and `getMyApplication` service joins:

```ts
type ApplicationStatus = "pending" | "in_review" | "accepted" | "rejected"
type StepStatus = "pending" | "in_review" | "awaiting_document" | "approved" | "rejected"

interface ApplicationDocument {
  id: string
  stepId: string
  documentLabel: string
  cloudinaryUrl: string
  submittedAt: string
}

interface ApplicationStep {
  stepId: string
  stepOrder: number
  title: string
  requiresDocument: boolean
  status: StepStatus
  reviewerNote: string | null
  reviewedAt: string | null
  documents: ApplicationDocument[]
}

interface MyApplicationScholarship {
  id: string
  title: string
  coverImageUrl: string | null
  deadline: string | null
}

// List shape
interface MyApplication {
  id: string
  status: ApplicationStatus
  currentStepOrder: number
  createdAt: string
  scholarship: MyApplicationScholarship
}

// Detail shape — includes full step progress
interface MyApplicationDetail extends MyApplication {
  updatedAt: string
  rejectionReason: string | null
  rejectedAtStep: number | null
  steps: ApplicationStep[]
}

interface ApplicationFilters {
  page?: number
  limit?: number
  status?: ApplicationStatus
}

interface PaginatedApplications {
  data: MyApplication[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}
```

---

## `queries/application.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type { ApplicationFilters, MyApplication, MyApplicationDetail, PaginatedApplications } from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const applicationKeys = {
  all: ["applications"] as const,
  mine: (filters?: ApplicationFilters) =>
    [...applicationKeys.all, "mine", filters] as const,
  detail: (id: string) =>
    [...applicationKeys.all, "detail", id] as const,
}

export const applicationApi = {
  getMine: (filters?: ApplicationFilters): Promise<PaginatedApplications> =>
    axios
      .get(`${base}/api/applications`, { params: filters, withCredentials: true })
      .then((r) => r.data),
  getById: (id: string): Promise<MyApplicationDetail> =>
    axios
      .get(`${base}/api/applications/${id}`, { withCredentials: true })
      .then((r) => r.data),
  withdraw: (id: string): Promise<void> =>
    axios
      .delete(`${base}/api/applications/${id}`, { withCredentials: true })
      .then((r) => r.data),
}

export const applicationQueries = {
  mine: (filters?: ApplicationFilters) =>
    queryOptions({
      queryKey: applicationKeys.mine(filters),
      queryFn: () => applicationApi.getMine(filters),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: applicationKeys.detail(id),
      queryFn: () => applicationApi.getById(id),
    }),
}
```

---

## Status Badge

A single `<StatusBadge status={...} />` component used on both tracker and detail pages:

```ts
const statusConfig: Record<ApplicationStatus, { label: string; className: string }> = {
  pending:   { label: "Pending",   className: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
  in_review: { label: "In Review", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  accepted:  { label: "Accepted",  className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  rejected:  { label: "Rejected",  className: "bg-red-500/10 text-red-500 border-red-500/20" },
}
```

Rendered as a pill with a thin border:

```tsx
<span
  className={cn(
    "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
    statusConfig[status].className,
  )}
>
  {statusConfig[status].label}
</span>
```

---

## Tracker Page — `/applications`

### Route

```ts
// src/routes/_protected/applications.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { z } from "zod"
import { applicationQueries, applicationKeys, applicationApi } from "#/queries/application"

const filtersSchema = z.object({
  status: z
    .enum(["pending", "in_review", "accepted", "rejected"])
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
})

export const Route = createFileRoute("/_protected/applications")({
  validateSearch: (search): ApplicationFilters => {
    const parsed = filtersSchema.safeParse(search)
    return parsed.success ? parsed.data : {}
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(applicationQueries.mine(deps)),
  component: ApplicationsPage,
})
```

### Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  My Applications                             [status filter tabs]     │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Scholarship title                    [Status badge]           │  │
│  │  Agency name · Country · Deadline                             │  │
│  │  Applied on [date]           [View details →]  [Withdraw]     │  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  ...                                                           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  [← Prev]  Page 1 of N  [Next →]                                    │
└──────────────────────────────────────────────────────────────────────┘
```

### Status Filter Tabs

URL-driven. Clicking a tab updates the `status` search param and re-runs the loader:

```tsx
const tabs: { label: string; value?: ApplicationStatus }[] = [
  { label: "All" },
  { label: "Pending",   value: "pending" },
  { label: "In Review", value: "in_review" },
  { label: "Accepted",  value: "accepted" },
  { label: "Rejected",  value: "rejected" },
]

// Navigate on tab click — clears page back to 1
navigate({ search: (prev) => ({ ...prev, status: tab.value, page: undefined }) })
```

### Application Card

Each card in the list shows:

| Field | Source |
| ----- | ------ |
| Cover image | `application.scholarship.coverImageUrl` (thumbnail, if set) |
| Scholarship title | `application.scholarship.title` |
| Status badge | `application.status` |
| Deadline | `application.scholarship.deadline` (formatted as `DD MMM YYYY`) |
| Applied date | `application.createdAt` (formatted as `DD MMM YYYY`) |
| Step progress | `Step {application.currentStepOrder}` — current review step indicator |
| View details | navigates to `/applications/$applicationId` |
| Withdraw button | only rendered when `application.status === "pending"` |

Deadline shows a warning color (amber) when within 7 days of expiry.

### Empty State

When `data.length === 0`:

- **No status filter active:** "You haven't applied to any scholarships yet." with a CTA to `/scholarships`.
- **Status filter active:** "No [status] applications." with a link to clear the filter.

### Pagination

```tsx
// currentPage from search.page ?? 1
// totalPages from data.meta.totalPages
<PaginationControls
  page={currentPage}
  totalPages={meta.totalPages}
  onPageChange={(p) => navigate({ search: (prev) => ({ ...prev, page: p }) })}
/>
```

### Withdrawal from the Tracker

The "Withdraw" button on a card opens a shadcn `<AlertDialog>` inline (not navigating away):

```tsx
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="outline" size="sm">Withdraw</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Withdraw application?</AlertDialogTitle>
      <AlertDialogDescription>
        You are withdrawing your application for{" "}
        <strong>{application.scholarship.title}</strong>. This cannot be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={handleWithdraw} disabled={isPending}>
        {isPending ? "Withdrawing…" : "Yes, withdraw"}
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

Withdrawal mutation:

```ts
const withdrawMutation = useMutation({
  mutationFn: () => applicationApi.withdraw(application.id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: applicationKeys.mine() })
    toast.success("Application withdrawn.")
  },
  onError: (err) => {
    toast.error(err instanceof Error ? err.message : "Something went wrong")
  },
})
```

---

## Detail Page — `/applications/$applicationId`

### Detail Route

```ts
// src/routes/_protected/applications.$applicationId.tsx
import { createFileRoute, Link } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { applicationQueries, applicationKeys, applicationApi } from "#/queries/application"

export const Route = createFileRoute("/_protected/applications/$applicationId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(applicationQueries.detail(params.applicationId)),
  component: ApplicationDetailPage,
})
```

### Detail Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ← Back to My Applications                                           │
│                                                                      │
│  [Scholarship title]                         [Status badge]          │
│                                                                      │
│  ┌─────────────────────────────────┐  ┌───────────────────────────┐ │
│  │  Scholarship Details            │  │  Your Application         │ │
│  │  ─────────────────              │  │  ─────────────            │ │
│  │  Country: ...                   │  │  Applied: [date]          │ │
│  │  Field of Study: ...            │  │  Status: [badge]          │ │
│  │  Degree Level: ...              │  │  Current step: N          │ │
│  │  Amount: ...                    │  │                           │ │
│  │  Deadline: ...                  │  │  Step 1 [title]    ✓      │ │
│  │                                 │  │  Step 2 [title]    ⏳     │ │
│  │  Description                    │  │  Step 3 [title]    ...    │ │
│  │  ...                            │  │                           │ │
│  │                                 │  │  [Withdraw button]        │ │
│  │  Eligibility Criteria           │  └───────────────────────────┘ │
│  │  ...                            │                                 │
│  │                                 │                                 │
│  │  Requirements                   │                                 │
│  │  ...                            │                                 │
│  └─────────────────────────────────┘                                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Application Sidebar Card Fields

| Field | Source | Condition |
| ----- | ------ | --------- |
| Applied date | `application.createdAt` | Always |
| Current step | `Step {application.currentStepOrder}` | Always |
| Rejection reason | `application.rejectionReason` | Only when `status === "rejected"` |
| Withdraw button | renders when `status === "pending"` | — |

Below the summary fields, render a step-by-step progress list from `application.steps`. For each step show its title, status badge, and — when `requiresDocument: true` — a list of submitted documents as links to their `cloudinaryUrl`. If the step has a `reviewerNote`, show it as a reviewer comment beneath the step row.

### Withdrawal from the Detail Page

Same `<AlertDialog>` pattern as the tracker. On success:

```ts
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: applicationKeys.mine() })
  toast.success("Application withdrawn.")
  router.navigate({ to: "/applications" })
}
```

---

## Animation Plan

### Tracker — card list entrance (stagger)

```tsx
import { motion } from "motion/react"

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055 } },
}
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32 } },
}

<motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-3">
  {applications.map((app) => (
    <motion.div key={app.id} variants={item}>
      <ApplicationCard application={app} />
    </motion.div>
  ))}
</motion.div>
```

### Status badge — cross-fade on update

When the tracker re-fetches after a status change (or on mount after the agency updated the record), the badge cross-fades so the colour change is smooth:

```tsx
<AnimatePresence mode="wait">
  <motion.span
    key={application.status}
    initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.85 }}
    transition={{ duration: 0.18 }}
    className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", statusConfig[application.status].className)}
  >
    {statusConfig[application.status].label}
  </motion.span>
</AnimatePresence>
```

### Detail page — entrance

```tsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
>
  {/* page content */}
</motion.div>
```

### AlertDialog — spring mount

shadcn's `AlertDialogContent` uses Radix `Dialog.Content`. Wrap the inner card in a `motion.div` for a spring entrance:

```tsx
// inside AlertDialogContent
<motion.div
  initial={{ opacity: 0, scale: 0.95, y: 12 }}
  animate={{ opacity: 1, scale: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 340, damping: 28 }}
>
  {/* content */}
</motion.div>
```

---

## Backend Contract Reference

All endpoints are live under `applicationsRouter` at `/api/applications`. All require `requireAuth`.

| Endpoint | Method | Auth | Body / Query | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `/api/applications` | `POST` | requireAuth + requireOnboarding | `{ scholarshipId }` | Apply to a scholarship — creates application + step progress rows |
| `/api/applications` | `GET` | requireAuth | `page, limit, status` (query) | List my applications (paginated) |
| `/api/applications/:id` | `GET` | requireAuth | — | Get single application with scholarship title + step progress |
| `/api/applications/:id` | `DELETE` | requireAuth | — | Withdraw — soft-deletes (`deletedAt`) only when `status === 'pending'`, returns 204 |
| `/api/applications/:id/steps/:stepId/document` | `POST` | requireAuth | `document` (multipart) + `{ documentLabel }` | Upload document for a step that has `requiresDocument: true` |

Query params for `GET /api/applications`:

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Max 100 |
| `status` | `ApplicationStatus` | — | Filter to one status |

**Schema notes:**

- `applications.status` enum: `pending | in_review | accepted | rejected`
- Step progress status enum: `pending | in_review | awaiting_document | approved | rejected`
- `applications.rejectionReason` — set by agency when bulk-rejecting; `applications.rejectedAtStep` records which step failed
- `applicationStepProgress.reviewerNote` — per-step note set by agency reviewer
- Withdrawal is a soft delete — `deletedAt` is set; the row stays in the DB. The student cannot re-apply (unique index on `(scholarshipId, userId)` still applies to non-deleted rows; `isNull(deletedAt)` is part of the lookup filter).
