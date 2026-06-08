# Scholarships

## Overview

Two types of scholarships live in the same `scholarships` table, differentiated by `type`:

| Type       | Source                       | How students apply            |
| ---------- | ---------------------------- | ----------------------------- |
| `internal` | Posted by an approved agency | In-app multi-step application |
| `external` | Scraped from external sites  | Redirect to `source_url`      |

**Internal scholarships** go through a status lifecycle: `draft` → `published` → `closed`. Only `published` scholarships are visible to students.

**External scholarships** are always visible once created. Clicking "Apply" redirects to the external site.

The student-facing browse and detail pages are under `_protected`. Agency scholarship management is documented under the API section and wired into the `queries/scholarship.ts` file with agency-scoped keys.

---

## End-to-End Flows

### Internal Scholarship — Agency Side

```text
1. Agency creates a scholarship draft
   POST /api/scholarships  { title, ... steps[] }  → status = draft
2. Agency edits steps (at least one required before publishing)
3. Agency publishes:
   POST /api/scholarships/:id/publish  → status = published
4. Students discover and apply (see applications.md)
5. When deadline passes or slots fill:
   POST /api/scholarships/:id/close  → status = closed (no new applications)
```

### External Scholarship — Scraper Side

```text
1. Admin inserts a row in scraper_sources (base_url, scraper_key, cron_schedule)
2. At startup, scheduler reads all active scraper_sources and registers repeatable BullMQ jobs
3. At cron time, ScraperWorker:
   a. Calls scraperFunctions[source.scraperKey](source)
   b. For each scholarship found:
      - If (scraper_source_id, external_id) exists → UPDATE title, description, deadline
      - Otherwise → INSERT with type = 'external'
   c. Updates scraper_sources.last_scraped_at = now()
4. Scraped scholarships appear immediately in the student browse list
```

---

## API (Backend)

### Agency — Scholarship Management

All agency scholarship routes require:
- `requireAuth`
- `requirePermission({ scholarship: [...] })`
- `requireApprovedAgency` (attached as `req.agency`)

#### `POST /api/scholarships`

Create a new internal scholarship as a draft.

**Content-Type:** `multipart/form-data`

| Field           | Type    | Required | Notes                                          |
| --------------- | ------- | -------- | ---------------------------------------------- |
| `title`         | string  | yes      |                                                |
| `description`   | string  | no       |                                                |
| `coverImage`    | file    | no       | Uploaded to `scholarship-hunt/scholarships/`   |
| `amount`        | number  | no       |                                                |
| `currency`      | string  | no       | ISO 3-letter code e.g. `USD`                   |
| `deadline`      | string  | no       | ISO datetime                                   |
| `minGpa`        | number  | no       | 0.00 – 4.00                                    |
| `maxGpa`        | number  | no       | Must be ≥ minGpa                               |
| `minAge`        | integer | no       |                                                |
| `maxAge`        | integer | no       | Must be ≥ minAge                               |
| `degreeLevel`   | string  | no       | `diploma`, `bachelor`, `master`, `phd`, `other`|
| `fieldOfStudy`  | string  | no       | Null means open to all fields                  |
| `nationality`   | string  | no       | Country name/code or `any`                     |
| `gender`        | string  | no       | `male`, `female`, `any`                        |
| `financialNeed` | boolean | no       | `true` = financial need required               |
| `steps`         | JSON    | no       | Array of step objects (optional at create, required before publish) |

Steps format:
```json
[
  { "stepOrder": 1, "title": "Submit Transcript", "description": "...", "requiresDocument": true },
  { "stepOrder": 2, "title": "Interview", "requiresDocument": false }
]
```

**Business rules:** `type` is always `internal` (set by backend). `status` is always `draft` on creation. `agency_id` set from `req.agency.id`. Steps must have sequential `step_order` starting at 1 with no gaps. Steps can be added later via `PUT /api/scholarships/:id`.

**Response `201`:** full scholarship object with `steps[]`.

---

#### `GET /api/scholarships/agency`

List all scholarships for the current agency (all statuses — draft, published, closed).

**Query params:** `status`, `page` (default 1), `limit` (default 20).

---

#### `GET /api/scholarships/agency/:id`

Get a single scholarship with its steps. Must belong to the current agency.

---

#### `PUT /api/scholarships/:id`

Update a scholarship. Requires `scholarship.update` permission.

**Business rules:**
- Cannot update a `closed` scholarship — return `409`.
- Cannot change `type` or `status` via this route.
- If `coverImage` provided, delete old Cloudinary asset and upload new one.
- If `steps` provided, existing `scholarship_steps` rows are deleted and re-inserted. Returns `409` if scholarship has active applications (steps change blocked).

---

#### `DELETE /api/scholarships/:id`

Soft-delete. Requires `scholarship.delete` permission (agency-admin only).

**Business rules:** Sets `deleted_at = now()`. Cannot delete `published` (close first) or a scholarship with active applications.

---

#### `POST /api/scholarships/:id/publish`

Transition `draft` → `published`. Requires `scholarship.publish` permission.

**Business rules:** Must have at least one step defined. Returns `400` if no steps. Returns `409` if already published or closed.

---

#### `POST /api/scholarships/:id/close`

Transition `published` → `closed`. Requires `scholarship.close` permission.

**Business rules:** Closing stops new applications; existing applications continue processing. Returns `409` if not in published status.

---

### Student — Scholarship Discovery

Student browse routes require `requireAuth` (not `requireOnboarding`). Applying (in [applications.md](./applications.md)) requires `requireOnboarding`.

#### `GET /api/scholarships`

Browse published scholarships. Returns both internal and external.

**Query params:**

| Param          | Type   | Notes                                                   |
| -------------- | ------ | ------------------------------------------------------- |
| `type`         | string | `internal`, `external`                                  |
| `degreeLevel`  | string | Filter by eligibility degree level                      |
| `fieldOfStudy` | string | Case-insensitive partial match                          |
| `nationality`  | string | Match `any` + exact country                             |
| `deadline`     | string | ISO date — only scholarships with deadline ≥ this       |
| `minAmount`    | number | Filter by scholarship amount                            |
| `search`       | string | Full-text search on title + description                 |
| `page`         | int    | Default `1`                                             |
| `limit`        | int    | Default `20`, max `100`                                 |
| `sortBy`       | string | `deadline`, `amount`, `createdAt` — default `createdAt` |
| `sortOrder`    | string | `asc`, `desc` — default `desc`                          |

**Business rules:** Internal: only `status = published` and `deleted_at IS NULL`. External: always included. Expired scholarships (deadline < now) still returned unless filtered.

---

#### `GET /api/scholarships/:id`

Get full details for a single scholarship, including steps (internal only) and agency info.

**Business rules:** Internal must be `published` (students cannot see drafts/closed). External always accessible. Returns `403` for draft/closed internal scholarships.

---

### External Scholarship Scraper

#### Architecture

```text
Admin inserts a scraper_sources row
         │
         ▼
BullMQ scraper queue → addCronRepeatableJob(sourceId, cronSchedule)
         │
         ▼  (at cron time)
ScraperWorker:
  1. Load scraper_sources row by id
  2. Call scraperFunctions[source.scraperKey](source)
  3. db.insert(scholarships).onConflictDoUpdate({
       target: [scholarships.scraperSourceId, scholarships.externalId],
       set: { title, description, deadline, updatedAt }
     })
  4. Update scraper_sources.last_scraped_at = now()
```

**Deduplication:** Unique index on `(scraper_source_id, external_id)`. `INSERT ... ON CONFLICT DO UPDATE` — new scholarships are inserted, existing ones refreshed. No duplicates ever.

#### Scraper Functions Registry

```ts
// src/workers/scraper/scrapers/index.ts
export const scraperFunctions: Record<string, ScraperFn> = {
  scholarshipcom: scrapeScholarshipCom,
  fastweb: scrapeFastweb,
}
```

Adding a new source: (1) write scraper function in `src/workers/scraper/scrapers/`, (2) register in index, (3) insert `scraper_sources` row. No deploy needed to add/activate/deactivate — toggle `is_active` in DB.

#### Job Registration at Startup

```ts
// src/workers/scraper/scheduler.ts
export async function registerScraperJobs() {
  const sources = await db.query.scraperSources.findMany({
    where: eq(scraperSources.isActive, true),
  })
  for (const source of sources) {
    await scraperQueue.add(
      `scrape:${source.id}`,
      { sourceId: source.id },
      { repeat: { pattern: source.cronSchedule } },
    )
  }
}
```

Call `registerScraperJobs()` once during server startup.

#### Admin Routes for Scraper Sources

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `GET /api/admin/scraper-sources` | GET | List all scraper sources |
| `POST /api/admin/scraper-sources` | POST | Add new source, immediately registers cron job in BullMQ |
| `PATCH /api/admin/scraper-sources/:id` | PATCH | Update `isActive`, `cronSchedule`, or `scraperKey` — reschedules BullMQ job |

Setting `isActive = false` removes the repeatable job. Setting `isActive = true` re-registers it.

### Module Location

```text
src/app/scholarships/
├── scholarships.route.ts
├── scholarships.controller.ts
├── scholarships.service.ts
└── scholarships.schema.ts

src/workers/scraper/
├── scraper.queue.ts
├── scraper.worker.ts
├── scheduler.ts
└── scrapers/
    ├── index.ts
    └── scholarshipcom.ts

src/app/admin/scraper-sources/
├── scraper-sources.route.ts
├── scraper-sources.controller.ts
└── scraper-sources.service.ts
```

---

## Web (Frontend)

### Routes

| Route | File | Purpose |
| ----- | ---- | ------- |
| `/scholarships` | `routes/_protected/scholarships.tsx` | Browse + search published scholarships |
| `/scholarships/$id` | `routes/_protected/scholarships/$id.tsx` | Detail page + apply entry point |

### TypeScript Types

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
  amount: string | null       // decimal as string from Drizzle
  currency: string | null
  deadline: string | null     // ISO timestamp
  eligibilityCriteria: string | null
  requirements: string | null
  maxApplicants: number | null
  currentApplicants: number | null
  createdAt: string
  updatedAt: string
}

interface ScholarshipFilters {
  page?: number          // default 1
  limit?: number         // default 20, max 100
  country?: string
  fieldOfStudy?: string
  degreeLevel?: string
  search?: string        // ilike on title + description
}

interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}
```

### `queries/scholarship.ts` (student-facing)

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const scholarshipKeys = {
  all: ["scholarships"] as const,
  list: (filters?: ScholarshipFilters) => [...scholarshipKeys.all, "list", filters] as const,
  detail: (id: string) => [...scholarshipKeys.all, "detail", id] as const,
  // Agency keys live under a nested namespace to avoid cache collisions
  agency: {
    all: ["scholarship", "agency"] as const,
    stats: () => [...scholarshipKeys.agency.all, "stats"] as const,
    list: (filters?: AgencyScholarshipFilters) =>
      [...scholarshipKeys.agency.all, "list", filters] as const,
    detail: (id: string) => [...scholarshipKeys.agency.all, "detail", id] as const,
    applications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
      [...scholarshipKeys.agency.all, "applications", scholarshipId, filters] as const,
  },
}

export const scholarshipApi = {
  // Student
  list: (filters?: ScholarshipFilters) =>
    axios.get(`${base}/api/scholarships`, { params: filters, withCredentials: true })
      .then(r => r.data as { data: AgencyScholarship[]; meta: PaginationMeta }),
  getById: (id: string) =>
    axios.get(`${base}/api/scholarships/${id}`, { withCredentials: true })
      .then(r => r.data as AgencyScholarship),
  apply: (scholarshipId: string, payload: { documentsUrl?: string | null }) =>
    axios.post(`${base}/api/scholarships/${scholarshipId}/apply`, payload, { withCredentials: true })
      .then(r => r.data),

  // Agency CRUD
  agencyStats: () =>
    axios.get(`${base}/api/scholarship/stats`, { withCredentials: true }).then(r => r.data),
  agencyList: (filters?: AgencyScholarshipFilters) =>
    axios.get(`${base}/api/scholarship`, { params: filters, withCredentials: true }).then(r => r.data),
  agencyCreate: (data: CreateScholarshipInput) =>
    axios.post(`${base}/api/scholarship`, data, { withCredentials: true }).then(r => r.data),
  agencyGet: (id: string) =>
    axios.get(`${base}/api/scholarship/${id}`, { withCredentials: true }).then(r => r.data),
  agencyUpdate: (id: string, data: UpdateScholarshipInput) =>
    axios.patch(`${base}/api/scholarship/${id}`, data, { withCredentials: true }).then(r => r.data),
  agencyPublish: (id: string) =>
    axios.patch(`${base}/api/scholarship/${id}/publish`, {}, { withCredentials: true }).then(r => r.data),
  agencyClose: (id: string) =>
    axios.patch(`${base}/api/scholarship/${id}/close`, {}, { withCredentials: true }).then(r => r.data),
  agencyDelete: (id: string) =>
    axios.delete(`${base}/api/scholarship/${id}`, { withCredentials: true }).then(r => r.data),
  listApplications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
    axios.get(`${base}/api/scholarship/${scholarshipId}/applications`, { params: filters, withCredentials: true }).then(r => r.data),
  reviewApplication: (scholarshipId: string, appId: string, data: { status: string; notes?: string | null }) =>
    axios.patch(`${base}/api/scholarship/${scholarshipId}/applications/${appId}`, data, { withCredentials: true }).then(r => r.data),
}

export const scholarshipQueries = {
  list: (filters?: ScholarshipFilters) =>
    queryOptions({ queryKey: scholarshipKeys.list(filters), queryFn: () => scholarshipApi.list(filters) }),
  detail: (id: string) =>
    queryOptions({ queryKey: scholarshipKeys.detail(id), queryFn: () => scholarshipApi.getById(id) }),
  agencyStats: () =>
    queryOptions({ queryKey: scholarshipKeys.agency.stats(), queryFn: () => scholarshipApi.agencyStats() }),
  agencyList: (filters?: AgencyScholarshipFilters) =>
    queryOptions({ queryKey: scholarshipKeys.agency.list(filters), queryFn: () => scholarshipApi.agencyList(filters) }),
  agencyDetail: (id: string) =>
    queryOptions({ queryKey: scholarshipKeys.agency.detail(id), queryFn: () => scholarshipApi.agencyGet(id) }),
  agencyApplications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.agency.applications(scholarshipId, filters),
      queryFn: () => scholarshipApi.listApplications(scholarshipId, filters),
    }),
}
```

### Browse Page (`/scholarships`)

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

Filters update URL search params and trigger a new query via `loaderDeps`:

```ts
const navigate = useNavigate({ from: "/scholarships" })
const filters = Route.useSearch()

function setFilter(patch: Partial<ScholarshipFilters>) {
  navigate({ search: (prev) => ({ ...prev, ...patch, page: 1 }), replace: true })
}
```

Filter controls: Search (debounced 300ms), Country (Select), Field of Study (Select), Degree Level (Select). **Clear filters** link appears when any filter is active.

**Scholarship Card:**

```text
┌─────────────────────────────────────────────────────┐
│  Cover image strip (if coverImageUrl, else gradient) │
│  Title                                              │
│  Agency name  (muted, sm)                           │
│  Description  (2-line clamp)                        │
│  Chips: 🌍 Country  📚 Field  🎓 Level  💰 Amount  │
│  Deadline: {relative}  ·  {n} / {max} applied      │
│  [ View Details → ]                                 │
└─────────────────────────────────────────────────────┘
```

- Amount: `null` or `0` → "Full-ride"; otherwise `{amount} {currency}`
- Deadline: < 7 days away → amber text; passed → red text + "Closed"
- `maxApplicants: null` → omit applicant count

Pagination: show at most 5 page buttons around the current page with ellipsis.

**Empty state:** "No scholarships found. Try adjusting your search or filters." + Clear filters link.

**Loading state:** 6 skeleton cards (`animate-pulse rounded-2xl border border-border bg-card h-64`).

### Detail Page (`/scholarships/$id`)

```ts
export const Route = createFileRoute("/_protected/scholarships/$id")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(scholarshipQueries.detail(params.id)),
  component: ScholarshipDetailPage,
  errorComponent: ({ error }) => <NotFound message="Scholarship not found or no longer accepting applications" />,
})
```

Two-column layout: left (description, eligibility, requirements), right sidebar (amount, deadline, country, field, degree, apply button). On mobile: sidebar drops below content, Apply button sticks to viewport bottom.

**Apply Button States:**

| Condition | Button |
| --------- | ------ |
| `status !== "published"` | Disabled — "Not accepting applications" |
| `currentApplicants >= maxApplicants` | Disabled — "Full" |
| Already applied | Disabled — "Applied" (with link to tracker) |
| Eligible, not applied | Enabled — "Apply Now" |

### Apply Dialog

A shadcn `Dialog` (not a full route) opened from the detail page. One optional field: `documentsUrl` (link to resume, portfolio, or Drive folder).

```ts
const applyMutation = useMutation({
  mutationFn: ({ scholarshipId, payload }) => scholarshipApi.apply(scholarshipId, payload),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: applicationKeys.mine() })
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.detail(params.id) })
    setDialogOpen(false)
    toast.success("Application submitted!")
    router.navigate({ to: "/applications" })
  },
})
```

**Error states:**

| Server error | Message shown |
| ------------ | ------------- |
| 404 — scholarship not found | Toast: "This scholarship is no longer available" |
| 400 — max applicants reached | Toast: "This scholarship is full" |
| 409 — already applied | Toast: "You have already applied to this scholarship" |

### Animation Plan (Motion)

#### Browse — card grid entrance stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
const item = { hidden: { opacity: 0, y: 20, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.32 } } }

<motion.div variants={container} initial="hidden" animate="show"
  className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
  {scholarships.map(s => (
    <motion.div key={s.id} variants={item} layout>
      <ScholarshipCard scholarship={s} />
    </motion.div>
  ))}
</motion.div>
```

`layout` on each card ensures the grid reflows smoothly when filters change.

#### Filter active indicator — layoutId spring

```tsx
{tabs.map(tab => (
  <button key={tab.value} className="relative px-3 py-1.5">
    {degreeLevel === tab.value && (
      <motion.div layoutId="degree-pill"
        className="absolute inset-0 rounded-lg bg-emerald-500/15"
        transition={{ type: "spring", stiffness: 400, damping: 32 }} />
    )}
    <span className="relative z-10">{tab.label}</span>
  </button>
))}
```

#### Card — hover lift

```tsx
<motion.div whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(0,0,0,0.18)" }}
  transition={{ duration: 0.2 }}
  className="rounded-2xl border border-border bg-card overflow-hidden cursor-pointer">
```

#### Detail page — entrance

```tsx
// Header section
<motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}>

// Sidebar card
<motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
  transition={{ delay: 0.2, duration: 0.4 }}>
```

#### Apply dialog — backdrop + card spring

```tsx
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
  className="fixed inset-0 bg-black/50 backdrop-blur-sm" />

<motion.div initial={{ opacity: 0, scale: 0.94, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
  exit={{ opacity: 0, scale: 0.94, y: 16 }}
  transition={{ type: "spring", stiffness: 340, damping: 28 }}>
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Description |
| -------- | ------ | ---- | ----------- |
| `GET /api/scholarships` | GET | requireAuth | Browse published scholarships (internal + external), paginated |
| `GET /api/scholarships/:id` | GET | requireAuth | Full scholarship detail with steps and agency info |
| `POST /api/scholarships` | POST | requireAuth + scholarship.create + requireApprovedAgency | Create draft internal scholarship |
| `PUT /api/scholarships/:id` | PUT | requireAuth + scholarship.update + requireApprovedAgency | Update scholarship (blocked for closed) |
| `DELETE /api/scholarships/:id` | DELETE | requireAuth + scholarship.delete + requireApprovedAgency | Soft-delete draft scholarship |
| `POST /api/scholarships/:id/publish` | POST | requireAuth + scholarship.publish + requireApprovedAgency | draft → published |
| `POST /api/scholarships/:id/close` | POST | requireAuth + scholarship.close + requireApprovedAgency | published → closed |

**Schema notes:**

- `scholarships.type` is `'internal'` (agency-created) or `'external'` (scraped). Only `internal` scholarships accept applications.
- `scholarships.status` enum: `draft | published | closed`. There is **no** `expired` value in the DB.
- `applications.status` enum: `pending | in_review | accepted | rejected`.
- Step progress status enum: `pending | in_review | awaiting_document | approved | rejected`.

**Apply error codes:**

| HTTP | When |
| ---- | ---- |
| 400 | Scholarship not found, not published, or `type !== 'internal'` |
| 409 | Scholarship has no steps defined |
| 409 | Duplicate — unique index on `(scholarshipId, userId)` |
| 400 | Withdrawal attempted on non-pending application |
