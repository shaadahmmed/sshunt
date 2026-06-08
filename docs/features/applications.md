# Applications

## Overview

Applications are for **internal scholarships only**. External scholarships have no in-app application — the student is redirected to `source_url`.

A scholarship defines one or more **steps**. The agency reviews the student's application step by step, in order. The application advances only after the current step is approved. When all steps are approved, the application is accepted and the student is automatically marked as alumni.

The apply action (`POST /api/applications`) is triggered from the scholarship detail page — see [scholarships.md](./scholarships.md#apply-dialog) for the dialog implementation.

---

## Status Lifecycles

### Application Status

```text
pending → in_review → accepted  (terminal)
                   ↘ rejected   (terminal)
```

| Status      | Meaning                                                   |
| ----------- | --------------------------------------------------------- |
| `pending`   | Submitted, not yet looked at by the agency                |
| `in_review` | Agency has opened the application and is reviewing        |
| `accepted`  | All steps approved — student becomes alumni automatically |
| `rejected`  | Agency rejected at some step                              |

### Step Status

```text
pending → in_review → approved            (terminal)
                   ↘ awaiting_document → in_review (after student uploads)
                   ↘ rejected             (terminal)
```

| Status              | Meaning                                                    |
| ------------------- | ---------------------------------------------------------- |
| `pending`           | Not yet reached (waiting for prior steps to complete)      |
| `in_review`         | Agency is actively reviewing this step                     |
| `awaiting_document` | Agency requested an additional document from the student   |
| `approved`          | Agency approved this step                                  |
| `rejected`          | Agency rejected at this step — application also set to rejected |

---

## End-to-End Flows

### Student Submits Application

```text
1. Student clicks Apply on a published internal scholarship
   POST /api/applications  { scholarshipId }
2. Backend:
   a. Verifies scholarship is published, student not already applied
   b. Creates applications row (status: pending, current_step_order: 1)
   c. Creates one application_step_progress row per step (all status: pending)
3. Application visible in /applications tracker
```

### Agency Reviews Application

```text
1. Agency sees new application (status: pending)
2. Agency opens it → PATCH /api/agency/applications/:id/steps/:stepId/review
   { action: 'start_review' } → step: in_review, application: in_review
3a. Step approved → { action: 'approve' }
    - step: approved
    - if more steps remain: current_step_order++, next step stays pending
    - if last step: application → accepted, user_profiles.is_alumni = true
3b. Document requested → { action: 'request_document', reviewerNote: '...' }
    - step: awaiting_document
    - student notified (in-app + email)
    - student uploads → step returns to in_review
3c. Step rejected → { action: 'reject', reviewerNote: '...' }
    - step: rejected
    - application → rejected, rejected_at_step = current_step_order
    - student notified (in-app + email)
4. Entire application rejected at any time:
   PATCH /api/agency/applications/:id/reject  { reason }
   → application: rejected, student notified
```

---

## API (Backend)

### Student Routes

#### `POST /api/applications`

Apply to an internal scholarship.

**Auth:** `requireAuth` + `requireOnboarding`

**Request body:** `{ "scholarshipId": "clz..." }`

**Business rules:** Scholarship must be `published` and `internal`. Student must not already have an application (`409`). Scholarship must not be `closed` (`409`).

**Response `201`:**

```json
{
  "data": {
    "id": "clz...",
    "scholarshipId": "clz...",
    "status": "pending",
    "currentStepOrder": 1,
    "steps": [
      { "stepId": "clz...", "stepOrder": 1, "title": "Submit Transcript", "status": "pending", "requiresDocument": true },
      { "stepId": "clz...", "stepOrder": 2, "title": "Interview", "status": "pending", "requiresDocument": false }
    ],
    "createdAt": "2025-06-01T10:00:00Z"
  },
  "message": "Application submitted"
}
```

---

#### `GET /api/applications`

List the current student's applications (paginated).

**Query params:** `status` (pending | in_review | accepted | rejected), `page` (default 1), `limit` (default 20).

**Response `200`:** `{ data: MyApplication[], meta: { total, page, limit } }`

---

#### `GET /api/applications/:id`

Get full application detail with per-step progress.

**Business rules:** Student can only view their own application — return `403` if `application.userId !== req.user.id`.

**Response `200`:** includes `steps[]` with per-step `reviewerNote`, `reviewedAt`, and `documents[]`.

---

#### `POST /api/applications/:id/steps/:stepId/document`

Upload a document for a step in `awaiting_document` status.

**Content-Type:** `multipart/form-data`

| Field           | Type   | Required | Notes                          |
| --------------- | ------ | -------- | ------------------------------ |
| `document`      | file   | yes      |                                |
| `documentLabel` | string | yes      | e.g. "Official Transcript"     |

**Business rules:** Step must be in `awaiting_document` status (`409` otherwise). File uploaded to `scholarship-hunt/applications/` on Cloudinary. After upload, step status → `in_review`. Agency notified via in-app notification.

**Response `201`:** `{ documentId, documentLabel, cloudinaryUrl, submittedAt, stepStatus: "in_review" }`

---

#### `DELETE /api/applications/:id`

Withdraw an application. Only allowed when `status === 'pending'`.

**Business rules:** Soft-delete (`deletedAt` set). Student cannot re-apply — unique index on `(scholarshipId, userId)` includes `isNull(deletedAt)` filter. Returns `400` if status is not `pending`. Returns `204` on success.

---

### Agency Routes

All agency application routes require `requireAuth` + `requirePermission({ scholarshipApplication: [...] })` + `requireApprovedAgency`. The agency can only access applications for their own scholarships — enforced by joining through `scholarships.agency_id`.

#### `GET /api/agency/applications`

List all applications for this agency's scholarships.

**Query params:** `scholarshipId`, `status`, `page`, `limit`.

**Response `200`:** includes `student: { id, name, email }` in each item.

---

#### `GET /api/agency/applications/:id`

Full application detail including all step progress and uploaded documents, plus student profile fields.

---

#### `PATCH /api/agency/applications/:id/steps/:stepId/review`

Update the status of a step.

**Request body:**
```json
{
  "action": "approve" | "request_document" | "reject" | "start_review",
  "reviewerNote": "required for request_document and reject"
}
```

| Action             | Step status after   | Application effect                                     |
| ------------------ | ------------------- | ------------------------------------------------------ |
| `start_review`     | `in_review`         | Application → `in_review` (if still `pending`)         |
| `approve`          | `approved`          | Advance to next step, or accept + mark alumni if last  |
| `request_document` | `awaiting_document` | Student notified to upload document                    |
| `reject`           | `rejected`          | Application → `rejected`, `rejected_at_step` set       |

**Business rules:** Can only act on the `current_step_order` step (`409` otherwise). `reviewerNote` required for `request_document` and `reject`.

---

#### `PATCH /api/agency/applications/:id/reject`

Reject an entire application immediately.

**Request body:** `{ "reason": "Application does not meet the eligibility requirements" }`

**Business rules:** Application must be `pending` or `in_review`. Sets `rejection_reason` and `rejected_at_step = current_step_order`. Student notified: in-app + email.

---

### Alumni Auto-Marking Trigger

When the agency approves the **last step**:

```ts
// Inside application service — approveStep()
if (allStepsApproved) {
  await db.update(applications).set({ status: 'accepted' }).where(eq(applications.id, applicationId))
  await db.update(userProfiles).set({ isAlumni: true }).where(eq(userProfiles.userId, application.userId))
  await notificationQueue.add('application-accepted', {
    userId: application.userId,
    scholarshipTitle: scholarship.title,
  })
}
```

`is_alumni` is **only set here** — never manually toggled via any API.

### Notification Triggers

| Event                          | Who is notified        | Channel          |
| ------------------------------ | ---------------------- | ---------------- |
| Application submitted          | Agency (admin + mods)  | In-app           |
| Step: `awaiting_document`      | Student                | In-app + email   |
| Step: `rejected`               | Student                | In-app + email   |
| Application: `rejected`        | Student                | In-app + email   |
| Application: `accepted`        | Student                | In-app + email   |
| Student uploads document       | Agency                 | In-app           |

All notifications queued via BullMQ `notification` queue — never sent inline.

### Module Location

```text
src/app/applications/
├── applications.route.ts
├── applications.controller.ts
├── applications.service.ts
└── applications.schema.ts
```

`/api/applications` → student-facing, registered in `applications` module.
`/api/agency/applications` → agency-facing, registered in `agency` module.

---

## Web (Frontend)

### TypeScript Types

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

// Detail shape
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
```

### `queries/application.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const applicationKeys = {
  all: ["applications"] as const,
  mine: (filters?: ApplicationFilters) => [...applicationKeys.all, "mine", filters] as const,
  detail: (id: string) => [...applicationKeys.all, "detail", id] as const,
}

export const applicationApi = {
  getMine: (filters?: ApplicationFilters) =>
    axios.get(`${base}/api/applications`, { params: filters, withCredentials: true }).then(r => r.data),
  getById: (id: string) =>
    axios.get(`${base}/api/applications/${id}`, { withCredentials: true }).then(r => r.data),
  withdraw: (id: string) =>
    axios.delete(`${base}/api/applications/${id}`, { withCredentials: true }).then(r => r.data),
}

export const applicationQueries = {
  mine: (filters?: ApplicationFilters) =>
    queryOptions({ queryKey: applicationKeys.mine(filters), queryFn: () => applicationApi.getMine(filters) }),
  detail: (id: string) =>
    queryOptions({ queryKey: applicationKeys.detail(id), queryFn: () => applicationApi.getById(id) }),
}
```

### Status Badge

```ts
const statusConfig: Record<ApplicationStatus, { label: string; className: string }> = {
  pending:   { label: "Pending",   className: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
  in_review: { label: "In Review", className: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  accepted:  { label: "Accepted",  className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  rejected:  { label: "Rejected",  className: "bg-red-500/10 text-red-500 border-red-500/20" },
}
```

### Tracker Page (`/applications`)

```ts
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

**Layout:**

```text
┌──────────────────────────────────────────────────────────────┐
│  My Applications                    [All][Pending][In Review] │
│                                     [Accepted][Rejected]      │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Scholarship title                   [Status badge]  │    │
│  │  Applied: [date] · Step N            [View][Withdraw] │    │
│  └──────────────────────────────────────────────────────┘    │
│  ...                                                          │
│  [← Prev]  Page 1 of N  [Next →]                             │
└──────────────────────────────────────────────────────────────┘
```

Status filter tabs update `?status=` search param and clear `page` to 1.

**Withdraw** — only rendered when `application.status === "pending"`. Opens a shadcn `AlertDialog`:

```ts
const withdrawMutation = useMutation({
  mutationFn: () => applicationApi.withdraw(application.id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: applicationKeys.mine() })
    toast.success("Application withdrawn.")
  },
})
```

**Empty state:**
- No filter active: "You haven't applied to any scholarships yet." + CTA to `/scholarships`.
- Filter active: "No [status] applications." + link to clear filter.

### Detail Page (`/applications/$applicationId`)

```ts
export const Route = createFileRoute("/_protected/applications/$applicationId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(applicationQueries.detail(params.applicationId)),
  component: ApplicationDetailPage,
})
```

**Layout:**

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ← Back to My Applications                                           │
│  [Scholarship title]                          [Status badge]         │
│                                                                      │
│  ┌─────────────────────────────┐  ┌───────────────────────────────┐ │
│  │  Scholarship Details        │  │  Your Application             │ │
│  │  Country · Field · Amount   │  │  Applied: [date] · Step N     │ │
│  │  Deadline · Description     │  │  Step 1 [title]    ✓          │ │
│  │  Eligibility · Requirements │  │  Step 2 [title]    ⏳         │ │
│  └─────────────────────────────┘  │  [Withdraw button]            │ │
│                                   └───────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

The step-by-step progress list shows each step's title, status badge, `reviewerNote` (if any), and documents list (with links to Cloudinary URLs) for steps where `requiresDocument: true`.

Withdrawal on the detail page navigates back to `/applications` on success.

### Animation Plan

#### Tracker — card list entrance (stagger)

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
const item = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.32 } } }

<motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-3">
  {applications.map((app) => (
    <motion.div key={app.id} variants={item}><ApplicationCard application={app} /></motion.div>
  ))}
</motion.div>
```

#### Status badge — cross-fade on update

```tsx
<AnimatePresence mode="wait">
  <motion.span key={application.status} initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
    transition={{ duration: 0.18 }}
    className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
      statusConfig[application.status].className)}>
    {statusConfig[application.status].label}
  </motion.span>
</AnimatePresence>
```

#### AlertDialog — spring mount

```tsx
<motion.div initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
  transition={{ type: "spring", stiffness: 340, damping: 28 }}>
  {/* content */}
</motion.div>
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Body / Query | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `/api/applications` | POST | requireAuth + requireOnboarding | `{ scholarshipId }` | Apply — creates application + step progress rows |
| `/api/applications` | GET | requireAuth | `page, limit, status` | List my applications |
| `/api/applications/:id` | GET | requireAuth | — | Single application with scholarship + step progress |
| `/api/applications/:id` | DELETE | requireAuth | — | Withdraw (soft-delete, only when `status === 'pending'`) — returns 204 |
| `/api/applications/:id/steps/:stepId/document` | POST | requireAuth | `document` (multipart) + `{ documentLabel }` | Upload document for awaiting_document step |
| `/api/agency/applications` | GET | requireAuth + `scholarshipApplication.read` + requireApprovedAgency | `scholarshipId, status, page, limit` | List agency's applications |
| `/api/agency/applications/:id` | GET | requireAuth + `scholarshipApplication.read` + requireApprovedAgency | — | Full application detail |
| `/api/agency/applications/:id/steps/:stepId/review` | PATCH | requireAuth + `scholarshipApplication.update` + requireApprovedAgency | `{ action, reviewerNote? }` | Review one step |
| `/api/agency/applications/:id/reject` | PATCH | requireAuth + `scholarshipApplication.update` + requireApprovedAgency | `{ reason }` | Bulk-reject entire application |

**Schema notes:**

- `applications.status` enum: `pending | in_review | accepted | rejected`
- Step progress status enum: `pending | in_review | awaiting_document | approved | rejected`
- `applications.rejectionReason` — set by agency on bulk reject; `applications.rejectedAtStep` records which step failed
- `applicationStepProgress.reviewerNote` — per-step note set by agency reviewer
- Withdrawal is soft-delete (`deletedAt` set); unique index on `(scholarshipId, userId)` prevents re-apply
