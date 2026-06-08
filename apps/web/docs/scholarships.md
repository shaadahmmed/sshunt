# Scholarships

Student-facing scholarship discovery and application. Two routes plus a query file.

| Route | File | Purpose |
| ----- | ---- | ------- |
| `/scholarships` | `routes/_protected/scholarships.tsx` | Browse + search published scholarships |
| `/scholarships/$id` | `routes/_protected/scholarships/$id.tsx` | Detail page + apply entry point |

Both are under `_protected` (auth guard required). Agency-side scholarship management is documented in [agency.md](./agency.md). Student application tracking is documented in [applications.md](./applications.md).

---

## Data Model

### `AgencyScholarship`

Inferred from `applications.service.ts` (the schema file `db/schema/agency-scholarship.ts` does not yet exist):

```ts
interface AgencyScholarship {
  id: string
  agencyUserId: string
  title: string
  description: string | null
  status: "draft" | "published" | "closed" | "expired"
  country: string | null
  fieldOfStudy: string | null
  degreeLevel: string | null
  amount: string | null          // decimal as string from Drizzle
  currency: string | null
  deadline: string | null        // ISO timestamp
  eligibilityCriteria: string | null
  requirements: string | null
  maxApplicants: number | null
  currentApplicants: number | null
  createdAt: string
  updatedAt: string
}
```

### `AgencyApplication`

Inferred from `applications.service.ts` (the schema file `db/schema/agency-applications.ts` does not yet exist):

```ts
interface AgencyApplication {
  id: string
  scholarshipId: string
  studentUserId: string
  agencyUserId: string
  status: "pending" | "under_review" | "accepted" | "rejected" | "waitlisted"
  documentsUrl: string | null
  notes: string | null
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
}
```

### `MyApplication`

Shape returned by `GET /api/applications` and `GET /api/applications/:id` (joined query):

```ts
interface MyApplication {
  id: string
  status: "pending" | "under_review" | "accepted" | "rejected" | "waitlisted"
  documentsUrl: string | null
  notes: string | null
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
  scholarship: {
    id: string
    title: string
    country: string | null
    fieldOfStudy: string | null
    degreeLevel: string | null
    amount: string | null
    currency: string | null
    deadline: string | null
    status: "draft" | "published" | "closed" | "expired"
    // detail endpoint only:
    description?: string | null
    eligibilityCriteria?: string | null
    requirements?: string | null
  }
  agencyName: string
}
```

### Browse filters

```ts
interface ScholarshipFilters {
  page?: number          // default 1
  limit?: number         // default 20, max 100
  country?: string
  fieldOfStudy?: string
  degreeLevel?: string
  search?: string        // matches title or description (ilike)
}
```

---

## Query File

```ts
// src/queries/scholarship.ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const scholarshipKeys = {
  all: ["scholarships"] as const,
  list: (filters?: ScholarshipFilters) =>
    [...scholarshipKeys.all, "list", filters] as const,
  detail: (id: string) =>
    [...scholarshipKeys.all, "detail", id] as const,
}

export const scholarshipApi = {
  list: (filters?: ScholarshipFilters) =>
    axios
      .get(`${base}/api/scholarships`, { params: filters, withCredentials: true })
      .then(r => r.data as { data: AgencyScholarship[]; meta: PaginationMeta }),
  getById: (id: string) =>
    axios
      .get(`${base}/api/scholarships/${id}`, { withCredentials: true })
      .then(r => r.data as AgencyScholarship),
  apply: (scholarshipId: string, payload: { documentsUrl?: string | null }) =>
    axios
      .post(`${base}/api/scholarships/${scholarshipId}/apply`, payload, { withCredentials: true })
      .then(r => r.data as AgencyApplication),
}

export const scholarshipQueries = {
  list: (filters?: ScholarshipFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.list(filters),
      queryFn: () => scholarshipApi.list(filters),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: scholarshipKeys.detail(id),
      queryFn: () => scholarshipApi.getById(id),
    }),
}

interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}
```

---

## Browse Page (`/scholarships`)

### Browse Route

```ts
export const Route = createFileRoute("/_protected/scholarships")({
  validateSearch: (search): ScholarshipFilters => ({
    page: Number(search.page) || 1,
    limit: Number(search.limit) || 20,
    country: String(search.country || ""),
    fieldOfStudy: String(search.fieldOfStudy || ""),
    degreeLevel: String(search.degreeLevel || ""),
    search: String(search.search || ""),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.list(deps)),
  component: ScholarshipsPage,
})
```

Search params drive the query so that filters survive page refresh and can be shared via URL.

### Layout

```text
┌──────────────────────────────────────────────────────────────────┐
│  Sticky sidebar from _protected layout (not duplicated here)     │
├──────────────────────────────────────────────────────────────────┤
│  Page header                                                     │
│    "Browse Scholarships"  ·  {total} results                     │
│                                                                  │
│  Filter bar                                                      │
│    [ 🔍 Search... ]  [ Country ▾ ]  [ Field ▾ ]  [ Level ▾ ]    │
│                                                                  │
│  Scholarship card grid  (3 cols lg / 2 cols md / 1 col sm)       │
│    ┌──────────┐ ┌──────────┐ ┌──────────┐                       │
│    │  Card    │ │  Card    │ │  Card    │                       │
│    └──────────┘ └──────────┘ └──────────┘                       │
│                                                                  │
│  Pagination bar                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Filter Bar

Filters update the URL search params and trigger a new query via `loaderDeps`. Use `useNavigate` + `Route.useSearch()`:

```ts
const navigate = useNavigate({ from: "/scholarships" })
const filters = Route.useSearch()

function setFilter(patch: Partial<ScholarshipFilters>) {
  navigate({
    search: (prev) => ({ ...prev, ...patch, page: 1 }),
    replace: true,
  })
}
```

| Control | Type | Query param |
| ------- | ---- | ----------- |
| Search | `Input` debounced 300ms | `search` |
| Country | `Select` | `country` |
| Field of study | `Select` | `fieldOfStudy` |
| Degree level | `Select` | `degreeLevel` |

Active filter count badge on a "Filters" button (mobile). On desktop show all three selects inline.

**Clear filters** link appears when any filter is active.

Degree level options mirror the backend enum: diploma, bachelor, master, phd, other (plus "Any" = clear the filter).

### Scholarship Card

```text
┌─────────────────────────────────────────────────────┐
│  Cover image strip (if coverImageUrl, else gradient) │
├─────────────────────────────────────────────────────┤
│  Title                                              │
│  Agency name  (muted, sm)                           │
│                                                     │
│  Description  (2-line clamp, text-sm, muted)        │
│                                                     │
│  Chips row:                                         │
│    🌍 Country   📚 Field   🎓 Level   💰 Amount    │
│                                                     │
│  Deadline: {relative date}  ·  {n} / {max} applied │
│                                                     │
│  [ View Details → ]                                 │
└─────────────────────────────────────────────────────┘
```

- Amount: `null` or `0` → "Full-ride"; otherwise `{amount} {currency}`
- Deadline: if < 7 days away → amber text; if passed → red text + "Closed"
- `maxApplicants: null` → omit the applicant count
- Card links to `/scholarships/${scholarship.id}`

### Pagination

Simple prev/next with page numbers. Wire to `search.page`:

```ts
<Button onClick={() => setFilter({ page: filters.page - 1 })} disabled={filters.page <= 1}>
  Previous
</Button>
{Array.from({ length: meta.totalPages }, (_, i) => (
  <Button
    key={i + 1}
    variant={filters.page === i + 1 ? "default" : "outline"}
    onClick={() => setFilter({ page: i + 1 })}
  >
    {i + 1}
  </Button>
))}
<Button onClick={() => setFilter({ page: filters.page + 1 })} disabled={filters.page >= meta.totalPages}>
  Next
</Button>
```

Show at most 5 page buttons around the current page with ellipsis.

### Empty State

When `data.length === 0`:

```text
┌──────────────────────────────────────────┐
│  (Search icon)                           │
│  No scholarships found                   │
│  Try adjusting your search or filters    │
│  [ Clear filters ]                       │
└──────────────────────────────────────────┘
```

### Loading State

Render 6 skeleton cards while the query is loading:

```tsx
{isLoading && Array.from({ length: 6 }).map((_, i) => (
  <div key={i} className="animate-pulse rounded-2xl border border-border bg-card h-64" />
))}
```

---

## Detail Page (`/scholarships/$id`)

### Route

```ts
export const Route = createFileRoute("/_protected/scholarships/$id")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.detail(params.id)),
  component: ScholarshipDetailPage,
  errorComponent: ({ error }) => (
    <NotFound message="Scholarship not found or no longer accepting applications" />
  ),
})
```

### Layout

```text
┌──────────────────────────────────────────────────────────────────┐
│  ← Back to scholarships                                          │
│                                                                  │
│  ┌──────────────────────────────────┐  ┌────────────────────┐   │
│  │  LEFT  (flex-1)                   │  │  RIGHT  (w-80)     │   │
│  │                                   │  │                    │   │
│  │  Cover image / gradient header    │  │  Sticky sidebar    │   │
│  │  Title + agency name              │  │                    │   │
│  │  Status badge                     │  │  Amount + currency │   │
│  │                                   │  │  Deadline          │   │
│  │  Description (full)               │  │  Country           │   │
│  │                                   │  │  Field of study    │   │
│  │  Eligibility criteria             │  │  Degree level      │   │
│  │                                   │  │  Max applicants    │   │
│  │  Requirements                     │  │                    │   │
│  │                                   │  │  [ Apply Now ]     │   │
│  └──────────────────────────────────┘  │  or status badge   │   │
│                                        └────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

On mobile: sidebar drops below the content, Apply button sticks to the bottom of the viewport.

### Apply Button States

| Condition | Button |
| --------- | ------ |
| `status !== "published"` | Disabled — "Not accepting applications" |
| `currentApplicants >= maxApplicants` | Disabled — "Full" |
| Already applied (check from `applicationQueries.mine()`) | Disabled — "Applied" (with link to tracker) |
| Eligible and not yet applied | Enabled — "Apply Now" |

Clicking "Apply Now" opens the apply dialog.

---

## Apply Dialog

A `Dialog` (shadcn, not a full page route) that opens from the detail page.

### Form

One optional field:

| Field | Component | Notes |
| ----- | --------- | ----- |
| `documentsUrl` | `Input type="url"` | Optional — link to a resume, portfolio, or Drive folder |

```ts
const applySchema = z.object({
  documentsUrl: z.string().url("Enter a valid URL").optional().or(z.literal("")),
})
```

```ts
const form = useForm({
  defaultValues: { documentsUrl: "" },
  validators: { onSubmit: applySchema },
  onSubmit: async ({ value }) => {
    await applyMutation.mutateAsync({
      scholarshipId: params.id,
      payload: { documentsUrl: value.documentsUrl || null },
    })
  },
})
```

### Mutation

```ts
const queryClient = useQueryClient()

const applyMutation = useMutation({
  mutationFn: ({ scholarshipId, payload }: { scholarshipId: string; payload: ApplyPayload }) =>
    scholarshipApi.apply(scholarshipId, payload),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: applicationKeys.mine() })
    // also invalidate the scholarship detail to update currentApplicants count
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.detail(params.id) })
    setDialogOpen(false)
    toast.success("Application submitted!")
    router.navigate({ to: "/applications" })
  },
  onError: (err) => {
    toast.error(err instanceof Error ? err.message : "Something went wrong")
  },
})
```

### Error States

| Server error | Message shown |
| ------------ | ------------- |
| 404 — scholarship not found | Toast: "This scholarship is no longer available" |
| 400 — max applicants reached | Toast: "This scholarship is full" |
| 409 — already applied | Toast: "You have already applied to this scholarship" |

### Dialog Layout

```text
┌──────────────────────────────────────────────┐
│  Apply to {scholarship.title}                │  header
│                                              │
│  Documents URL (optional)                    │
│  [ https://... _________________ ]           │
│  Enter a link to your resume or portfolio.   │
│  You can also leave this blank and send      │
│  documents directly via email.               │
│                                              │
│                     [ Cancel ]  [ Submit ]   │
└──────────────────────────────────────────────┘
```

---

## Animation Plan (Motion)

### Browse page — card grid entrance stagger

```tsx
import { motion } from "motion/react"

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055 } },
}
const item = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  show:   { opacity: 1, y: 0,  scale: 1, transition: { duration: 0.32 } },
}

<motion.div
  variants={container}
  initial="hidden"
  animate="show"
  className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
>
  {scholarships.map(s => (
    <motion.div key={s.id} variants={item} layout>
      <ScholarshipCard scholarship={s} />
    </motion.div>
  ))}
</motion.div>
```

`layout` on each card ensures the grid reflows smoothly when filters change.

### Filter active indicator — layoutId spring

```tsx
{tabs.map(tab => (
  <button key={tab.value} className="relative px-3 py-1.5" onClick={() => setDegreeLevel(tab.value)}>
    {degreeLevel === tab.value && (
      <motion.div
        layoutId="degree-pill"
        className="absolute inset-0 rounded-lg bg-emerald-500/15"
        transition={{ type: "spring", stiffness: 400, damping: 32 }}
      />
    )}
    <span className="relative z-10">{tab.label}</span>
  </button>
))}
```

### Scholarship card — hover lift

```tsx
<motion.div
  whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(0,0,0,0.18)" }}
  transition={{ duration: 0.2 }}
  className="rounded-2xl border border-border bg-card overflow-hidden cursor-pointer"
>
  <Link to="/scholarships/$id" params={{ id: scholarship.id }}>
    {/* card content */}
  </Link>
</motion.div>
```

### Detail page — entrance

```tsx
// Header section
<motion.div
  initial={{ opacity: 0, y: 24 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
>

// Content sections stagger
{sections.map((section, i) => (
  <motion.section
    key={section.id}
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1 + i * 0.07, duration: 0.35 }}
  >

// Sidebar card
<motion.div
  initial={{ opacity: 0, x: 20 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ delay: 0.2, duration: 0.4 }}
>
```

### Apply dialog — backdrop + card spring

```tsx
// Backdrop
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: 0 }}
  className="fixed inset-0 bg-black/50 backdrop-blur-sm"
/>

// Dialog card
<motion.div
  initial={{ opacity: 0, scale: 0.94, y: 16 }}
  animate={{ opacity: 1, scale: 1,    y: 0  }}
  exit={  { opacity: 0, scale: 0.94, y: 16 }}
  transition={{ type: "spring", stiffness: 340, damping: 28 }}
>
  {/* dialog content */}
</motion.div>
```

Wrap in `<AnimatePresence>` keyed to `dialogOpen`.

### Submit button — label ↔ spinner

```tsx
<AnimatePresence mode="wait">
  {applyMutation.isPending ? (
    <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Spinner className="size-4" /> Submitting…
    </motion.span>
  ) : (
    <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      Submit Application
    </motion.span>
  )}
</AnimatePresence>
```

---

## Backend Contract Reference

All student-facing scholarship and application endpoints are live. `scholarshipsRouter` is mounted at `/api/scholarships`; `applicationsRouter` at `/api/applications`. Both require `requireAuth`.

| Endpoint | Method | Auth | Body | Response |
| -------- | ------ | ---- | ---- | -------- |
| `/api/scholarships` | GET | any auth | `page, limit, fieldOfStudy, degreeLevel, search` (query) | `{ data: Scholarship[], meta: PaginationMeta }` |
| `/api/scholarships/:id` | GET | any auth | — | `Scholarship` |
| `/api/applications` | POST | requireAuth + requireOnboarding | `{ scholarshipId }` | `Application` with `steps[]` (201) |
| `/api/applications` | GET | requireAuth | `page, limit, status` (query) | `{ data: Application[], meta }` |
| `/api/applications/:id` | GET | requireAuth | — | `Application` (with scholarship + steps + agency) |
| `/api/applications/:id` | DELETE | requireAuth | — | 204 (only if status = `'pending'`) |
| `/api/applications/:id/steps/:stepId/document` | POST | requireAuth | `document` (multipart) + `{ documentLabel }` | `ApplicationDocument` (201) |

**Apply error codes:**

| HTTP | Message | When |
| ---- | ------- | ---- |
| 400 | Scholarship not found or not accepting applications | Missing, not published, or `type !== 'internal'` |
| 409 | This scholarship is not accepting applications yet | Scholarship has no steps defined |
| 409 | You have already applied to this scholarship | Duplicate — unique index on `(scholarshipId, userId)` |
| 400 | Only pending applications can be withdrawn | Withdrawal attempted on non-pending application |

**Schema notes:**

- `scholarships.type` is `'internal'` (agency-created) or `'external'` (scraped). Only `internal` scholarships accept applications.
- `scholarships.status` enum: `draft | published | closed`. There is no `expired` value.
- `scholarships.coverImageUrl` exists on the unified table.
- `applications.status` enum: `pending | in_review | accepted | rejected`.
- Step progress status enum: `pending | in_review | awaiting_document | approved | rejected`.
