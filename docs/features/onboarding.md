# Onboarding

## Overview

After signup and email verification, users are routed to an onboarding wizard before accessing the platform. Onboarding is **mandatory** — no other features are accessible until it is complete.

- **Students** complete a 4-step wizard (Profile → Education → Tests → Social Links) before accessing home, scholarships, or alumni.
- **Agencies** complete a 2-step wizard (Agency Info → Details) before reaching the agency dashboard, then wait for admin approval.

The profile data from student onboarding feeds the **recommendation engine** — every eligibility field maps directly to a scholarship criteria field.

---

## End-to-End Flows

### Student Onboarding

```text
1. User signs up → email verification sent
2. User verifies email → session created, email_verified = true
3. Frontend loads /onboarding (beforeLoad checks onboarding flag)
4. Loader prefetches GET /api/onboarding/status → { onboarding: true, currentStep: N }
5. Wizard resumes at currentStep (GREATEST semantics — never decrements on refresh)
6. User completes 4 steps (submitting each step separately)
7. User clicks Complete → POST /api/onboarding/complete
8. Backend sets user.onboarding = false
9. Frontend invalidates session cache → navigates to /home
```

On subsequent logins:

- `session.user.onboarding === true` → redirect to `/onboarding` (dropped off mid-flow)
- `session.user.onboarding === false` → proceed to `/home`

### Agency Onboarding

```text
1. Agency-admin signs up (email/password)
2. Email verified → redirected to /agency-onboarding
3. Fills 2-step form (Agency Info + Details)
4. POST /api/agency-onboarding/complete
5. Backend sets user.onboarding = false; agency.status = 'pending'
6. Frontend navigates to /agency/dashboard
7. Dashboard shows "Under Review" state until admin approves
```

---

## API (Backend)

All onboarding routes require `requireAuth`. No further permission check — a user can only access their own onboarding data.

### Student Endpoints

#### `GET /api/onboarding/status`

Check whether the current user has completed onboarding.

**Response `200`:**

```json
{
  "data": { "completed": false, "profile": null },
  "message": "Onboarding status fetched"
}
```

If completed, `profile` contains the full profile object.

---

#### `POST /api/onboarding/avatar`

Upload a profile picture. Fires on file select — separate from the profile form submit.

**Content-Type:** `multipart/form-data`

**Auth:** `requireAuth` + `requirePermission({ scholarshipApplication: ['create'] })`

**Request fields:**

| Field    | Type | Required | Notes                                                  |
| -------- | ---- | -------- | ------------------------------------------------------ |
| `avatar` | file | **yes**  | JPEG, PNG, or WebP · max 5 MB · stored in `scholarship-hunt/users/` |

**Response `200`:**

```json
{ "data": { "avatarUrl": "https://res.cloudinary.com/..." }, "message": "Avatar uploaded" }
```

**Errors:**

| Status | Reason |
| ------ | ------ |
| `400`  | No file attached |
| `400`  | Wrong file type |

---

#### `POST /api/onboarding/profile`

Submit Step 0 — Profile fields. **Content-Type:** `application/json`

**Request body:**

| Field         | Type   | Required | Notes                                          |
| ------------- | ------ | -------- | ---------------------------------------------- |
| `username`    | string | no       | 3–30 chars · `[a-z0-9_-]` only                |
| `bio`         | string | no       | max 500 chars                                  |
| `dateOfBirth` | string | no       | ISO date `YYYY-MM-DD`                          |
| `gender`      | string | no       | `male`, `female`, `other`, `prefer_not_to_say` |
| `nationality` | string | no       | Country name                                   |

**Response `200`:** `{ data: { currentStep: 1 }, message }`

---

#### `POST /api/onboarding/education`

Submit Step 1 — Education entries.

**Request:** `{ entries: EducationEntry[] }` — at least one entry with `institution` required.

**Response `200`:** `{ message, currentStep: 2 }`

---

#### `POST /api/onboarding/test`

Submit Step 2 — Test scores (optional step).

**Request:** `{ entries: TestEntry[] }` — send empty array to skip.

**Response `200`:** `{ message, currentStep: 3 }`

---

#### `POST /api/onboarding/social-links`

Submit Step 3 — Social links (optional step).

**Request:** `{ entries: SocialLinkEntry[] }` — send empty array to skip.

**Response `200`:** `{ message, currentStep: 4 }`

---

#### `POST /api/onboarding/complete`

Finalize student onboarding. Sets `user.onboarding = false`.

**Response `201`:** `{ message, onboarding: false }`

**Errors:**

| Status | Condition                            |
| ------ | ------------------------------------ |
| `400`  | Validation failure (Zod)             |
| `401`  | Not authenticated                    |
| `409`  | Profile already exists (already done)|

---

#### `PUT /api/onboarding/profile`

Update profile after onboarding is complete. All fields optional — only provided fields are updated. Avatar replacement deletes the old Cloudinary asset. `isAlumni` is **not** updatable via this endpoint.

---

### Agency Endpoints

#### `GET /api/agency-onboarding/status`

Check agency onboarding completion.

**Response `200`:** `{ data: { completed: boolean, currentStep: number }, message }`

---

#### `POST /api/agency-onboarding/info`

Submit Step 0 — Agency Info.

**Request:** `AgencyInfoPayload` (see TypeScript Types below)

**Response `200`:** `{ message, currentStep: 1 }`

---

#### `POST /api/agency-onboarding/details`

Submit Step 1 — Agency Details (optional step).

**Request:** `AgencyDetailsPayload`

**Response `200`:** `{ message, currentStep: 2 }`

---

#### `POST /api/agency-onboarding/complete`

Finalize agency onboarding. Sets `user.onboarding = false`; agency row has `status: 'pending'`.

**Response `200`:** `{ message, onboarding: false }`

---

### Middleware: `requireOnboarding`

Added to routes that require a complete profile (e.g. applying to scholarships):

```ts
// src/middleware/onboarding.middleware.ts
export async function requireOnboarding(req, res, next) {
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, req.user.id),
  })
  if (!profile?.onboardingCompleted) {
    return next(createHttpError.Forbidden('Complete onboarding before accessing this resource'))
  }
  next()
}
```

Usage: `router.post('/apply', requireAuth, requireOnboarding, requirePermission(...), controller)`

### Profile → Scholarship Recommendation Mapping

| `user_profiles` field | Matches `scholarships` field | Match logic                               |
| --------------------- | ---------------------------- | ----------------------------------------- |
| `gpa`                 | `min_gpa`, `max_gpa`         | Profile GPA falls within scholarship range|
| `degree_level`        | `degree_level`               | Exact match                               |
| `field_of_study`      | `field_of_study`             | Case-insensitive or `null` (open to all)  |
| `nationality`         | `nationality`                | Match or scholarship has `any`            |
| `gender`              | `gender`                     | Match or scholarship has `any`            |
| `date_of_birth`       | `min_age`, `max_age`         | Age calculated at query time from DOB     |
| —                     | `financial_need`             | Not in profile V1 — treated as always matched |

### Module Location

```text
src/app/onboarding/
├── onboarding.route.ts
├── onboarding.controller.ts
├── onboarding.service.ts
└── onboarding.schema.ts
```

Registered at `/api/onboarding` and `/api/agency-onboarding` in `src/app.ts`.

---

## Web (Frontend)

### Route Files

```ts
// routes/_protected/onboarding.tsx
export const Route = createFileRoute("/_protected/onboarding")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient.ensureQueryData(authQueries.session())
    const session = result?.data
    if (!session) throw redirect({ to: "/auth/login" })
    if (!session.user.onboarding) throw redirect({ to: "/home" })
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(onboardingQueries.studentStatus()),
  component: OnboardingPage,
})

// routes/_protected/agency-onboarding.tsx
export const Route = createFileRoute("/_protected/agency-onboarding")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient.ensureQueryData(authQueries.session())
    const session = result?.data
    if (!session) throw redirect({ to: "/auth/login" })
    if (!session.user.onboarding) throw redirect({ to: "/agency/dashboard" })
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(onboardingQueries.agencyStatus()),
  component: AgencyOnboardingPage,
})
```

### TypeScript Types (`src/lib/types.ts`)

```ts
export type GenderValue = "male" | "female" | "other" | "prefer_not_to_say"
export type EducationLevel =
  | "ssc" | "hsc" | "o-level" | "a-level"
  | "undergraduate" | "postgraduate" | "phd"
export type SocialPlatform =
  | "linkedin" | "github" | "twitter" | "portfolio" | "facebook" | "other"

export interface ProfileStepPayload {
  username?: string | null      // 3–30 chars, [a-z0-9_-]
  bio?: string | null
  dateOfBirth?: string | null   // ISO date "YYYY-MM-DD"
  gender?: GenderValue | null
  nationality?: string | null
}

export interface EducationEntry {
  currentLevel?: EducationLevel | null
  institution?: string | null
  subject?: string | null
  gpa?: string | null           // decimal string e.g. "3.85"
  passingYear?: number | null
  isCurrentlyStudying: boolean
}

export interface TestEntry {
  testName: string
  score?: string | null
  maxScore?: string | null
}

export interface SocialLinkEntry {
  platform: SocialPlatform
  url: string
}

export interface AgencyInfoPayload {
  agencyName: string
  agencyDescription: string
  agencyPhone: string
  agencyAddress: string
  agencyRegistrationNumber: string
  contactPersonName: string
  contactPersonPosition: string
  agencyWebsite?: string | null
  agencyType?: string | null
  foundedYear?: number | null
}

export interface AgencyDetailsPayload {
  bio?: string | null
  licenseNumber?: string | null
}

export interface OnboardingStatus {
  onboarding: boolean
  currentStep: number
}
```

### Query File (`src/queries/onboarding.ts`)

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const onboardingKeys = {
  all: ["onboarding"] as const,
  studentStatus: () => [...onboardingKeys.all, "student-status"] as const,
  agencyStatus: () => [...onboardingKeys.all, "agency-status"] as const,
}

export const onboardingApi = {
  // Student
  getStudentStatus: () =>
    axios.get(`${base}/api/onboarding/status`, { withCredentials: true }).then(r => r.data),
  submitProfile: (data: ProfileStepPayload) =>
    axios.post(`${base}/api/onboarding/profile`, data, { withCredentials: true }).then(r => r.data),
  submitEducation: (data: { entries: EducationEntry[] }) =>
    axios.post(`${base}/api/onboarding/education`, data, { withCredentials: true }).then(r => r.data),
  submitTest: (data: { entries: TestEntry[] }) =>
    axios.post(`${base}/api/onboarding/test`, data, { withCredentials: true }).then(r => r.data),
  submitSocialLinks: (data: { entries: SocialLinkEntry[] }) =>
    axios.post(`${base}/api/onboarding/social-links`, data, { withCredentials: true }).then(r => r.data),
  completeStudent: () =>
    axios.post(`${base}/api/onboarding/complete`, {}, { withCredentials: true }).then(r => r.data),

  // Agency
  getAgencyStatus: () =>
    axios.get(`${base}/api/agency-onboarding/status`, { withCredentials: true }).then(r => r.data),
  submitAgencyInfo: (data: AgencyInfoPayload) =>
    axios.post(`${base}/api/agency-onboarding/info`, data, { withCredentials: true }).then(r => r.data),
  submitAgencyDetails: (data: AgencyDetailsPayload) =>
    axios.post(`${base}/api/agency-onboarding/details`, data, { withCredentials: true }).then(r => r.data),
  completeAgency: () =>
    axios.post(`${base}/api/agency-onboarding/complete`, {}, { withCredentials: true }).then(r => r.data),
}

export const onboardingQueries = {
  studentStatus: () =>
    queryOptions({ queryKey: onboardingKeys.studentStatus(), queryFn: () => onboardingApi.getStudentStatus() }),
  agencyStatus: () =>
    queryOptions({ queryKey: onboardingKeys.agencyStatus(), queryFn: () => onboardingApi.getAgencyStatus() }),
}
```

### Page Layout

```text
┌────────────────────────────────────────────────────┐
│  Logo (GraduationCap + "Scholarship Hunt")          │
│  centered, max-w-lg, min-h-screen, py-10            │
│                                                     │
│  Step indicator                                     │
│  ①──────②──────③──────④   ← student (4 steps)     │
│  ①──────②              ← agency (2 steps)          │
│                                                     │
│  ┌────────────────────────────────────────────┐    │
│  │  rounded-2xl, p-8, bg-card                  │    │
│  │  Step heading + subtext                     │    │
│  │  Form fields (animated in/out on step swap) │    │
│  │  [ Back ]  [ Next / Complete ]              │    │
│  │  Skip link  (optional steps only)           │    │
│  └────────────────────────────────────────────┘    │
└────────────────────────────────────────────────────┘
```

**Step indicator states:**

```text
Completed step:  filled emerald circle, checkmark
Active step:     filled emerald circle, ring-4 ring-emerald-500/20, step number
Future step:     muted border circle, step number
Connector line:  completed side → emerald-500 / pending side → border/white-10
```

The indicator is display-only — clicking a dot does nothing. Back button is the only way to return to a previous step.

### Step Resume

The server stores `currentStep` using `GREATEST` semantics (never decrements). The loader prefetches this value and the wizard initialises from it:

```ts
const loaderData = Route.useLoaderData()
const [step, setStep] = useState(loaderData?.currentStep ?? 0)
```

### Form Implementation Pattern

```tsx
import { useForm } from "@tanstack/react-form"

// Multi-entry steps — store entries array as top-level field
const form = useForm({
  defaultValues: { entries: [blankEducationEntry()] },
  validators: { onSubmit: educationSchema },
  onSubmit: async ({ value }) => {
    const cleaned = value.entries.filter(e => e.institution)
    await onboardingApi.submitEducation({ entries: cleaned })
    goForward()
  },
})

// Adding an entry
form.setFieldValue("entries", [...form.getFieldValue("entries"), blankEducationEntry()])

// Removing at index i
form.setFieldValue("entries", form.getFieldValue("entries").filter((_, idx) => idx !== i))
```

Each blank entry gets a `_uid` from `crypto.randomUUID()` — use this as the React list key, never the array index. Strip `_uid` before sending to the API.

### Student Wizard — Step Specs

#### Step 0 — Profile (all optional)

| Field         | Component             | Notes                                                                                               |
| ------------- | --------------------- | --------------------------------------------------------------------------------------------------- |
| avatar        | `AvatarUpload`        | Circular button; uploads on file select via `POST /api/onboarding/avatar`; JPEG/PNG/WebP, max 5 MB |
| `username`    | `Input` with `@` prefix | 3–30 chars, `[a-z0-9_-]` · forced lowercase on keystroke                                        |
| `bio`         | `Textarea` min-h-20   | max 500 chars                                                                                       |
| `dateOfBirth` | `Popover` + `Calendar` | mode="single", `captionLayout="dropdown"`, fromYear=1950, toYear=current−5; stored as `"YYYY-MM-DD"` |
| `gender`      | `Select`              | male / female / other / prefer_not_to_say                                                           |
| `nationality` | `Input`               | free text                                                                                           |

#### Step 1 — Education (at least one entry required)

| Field | Component | Required |
| ----- | --------- | -------- |
| `currentLevel` | `Select` | no |
| `institution` | `Input` | **yes** |
| `subject` | `Input` | no |
| `gpa` | `Input type="number" step="0.01"` | no |
| `passingYear` | `Input type="number"` | no |
| `isCurrentlyStudying` | `Checkbox` | no |

`isCurrentlyStudying` checked → clears `passingYear`. First entry cannot be removed when it is the only one.

#### Step 2 — Tests (optional, skippable)

| Field | Component | Required |
| ----- | --------- | -------- |
| `testName` | `Input` | **yes** |
| `score` | `Input type="number"` | no |
| `maxScore` | `Input type="number"` | no |

**Skip:** calls `onboardingApi.submitTest({ entries: [] })` and advances.

#### Step 3 — Social Links (optional, skippable)

Per-entry inline row layout: platform 40% + url flex-1 + remove button.

| Field | Component | Required |
| ----- | --------- | -------- |
| `platform` | `Select` | **yes** |
| `url` | `Input type="url"` | **yes** |

Platforms: linkedin, github, twitter, portfolio, facebook, other.

**On Complete:**

```ts
await onboardingApi.submitSocialLinks({ entries })
await onboardingApi.completeStudent()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/home" })
```

### Agency Wizard — Step Specs

#### Step 0 — Agency Info (required fields)

| Field | Component | Required |
| ----- | --------- | -------- |
| `agencyName` | `Input` | **yes** |
| `agencyDescription` | `Textarea` min-h-20 | **yes** |
| `agencyPhone` | `Input type="tel"` | **yes** |
| `agencyAddress` | `Input` | **yes** |
| `agencyRegistrationNumber` | `Input` | **yes** |
| `contactPersonName` | `Input` | **yes** |
| `contactPersonPosition` | `Input` | **yes** |
| `agencyWebsite` | `Input type="url"` | no |
| `agencyType` | `Select` | no |
| `foundedYear` | `Input type="number"` | no |

Agency type options: government, ngo, private, university, foundation, other.

#### Step 1 — Agency Details (optional, skippable)

| Field | Component | Notes |
| ----- | --------- | ----- |
| `bio` | `Textarea` min-h-24 | Agency mission and history |
| `licenseNumber` | `Input` | Operating license |

**On Complete:**

```ts
await onboardingApi.submitAgencyDetails({ bio, licenseNumber })
await onboardingApi.completeAgency()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/agency/dashboard" })
```

### Session Invalidation (Critical)

After `completeStudent()` or `completeAgency()`, the server sets `user.onboarding = false`. Without cache invalidation the auth guard redirects back to the wizard. Always invalidate **before** navigating:

```ts
await onboardingApi.completeStudent()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/home" })
```

### Error Handling

All API errors surface as Sonner toasts:

```ts
try {
  await onboardingApi.submitProfile(payload)
  goForward()
} catch (err) {
  toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.")
}
```

Zod validation errors render inline below each field from `field.state.meta.errors`. The Next/Complete button is disabled while `form.state.isSubmitting`.

### Animation Plan (Motion)

#### Step transition — directional slide

```tsx
const [direction, setDirection] = useState(1)  // 1 = forward, -1 = backward

const variants = {
  enter:  (d: number) => ({ opacity: 0, x: d * 40 }),
  center: { opacity: 1, x: 0 },
  exit:   (d: number) => ({ opacity: 0, x: d * -40 }),
}

<AnimatePresence mode="wait" custom={direction}>
  <motion.div key={step} custom={direction} variants={variants}
    initial="enter" animate="center" exit="exit"
    transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}>
    {stepContent}
  </motion.div>
</AnimatePresence>
```

#### Step indicator — connector fill

```tsx
<motion.div className="mt-4 h-px flex-1 bg-emerald-500 origin-left"
  initial={{ scaleX: 0 }} animate={{ scaleX: i < step ? 1 : 0 }}
  transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }} />
```

#### Multi-entry list — item entrance and exit

```tsx
<AnimatePresence>
  {entries.map((entry) => (
    <motion.div key={entry._uid} layout
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.22 }}>
      {/* entry card */}
    </motion.div>
  ))}
</AnimatePresence>
```

Use `layout` so remaining cards reflow smoothly when one is removed.

#### Completion — success state

```tsx
{done ? (
  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
    className="flex flex-col items-center py-8 text-center">
    <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
      className="mb-5 flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
      <CheckCircle2 className="size-8 text-emerald-400" />
    </motion.div>
    <h2 className="font-bold font-heading text-xl">You're all set!</h2>
  </motion.div>
) : null}
```

Navigate after ~800ms so the animation completes: `setDone(true); setTimeout(() => router.navigate({ to: "/home" }), 800)`

---

## Backend Contract Reference

| Endpoint | Method | Auth | Body | Response |
| -------- | ------ | ---- | ---- | -------- |
| `/api/onboarding/status` | GET | requireAuth | — | `{ data: { onboardingCompleted, currentStep } }` |
| `/api/onboarding/avatar` | POST | requireAuth | `multipart/form-data` — `avatar` file | `{ data: { avatarUrl } }` |
| `/api/onboarding/profile` | POST | requireAuth | `ProfileStepPayload` (JSON) | `{ data: { currentStep: 1 } }` |
| `/api/onboarding/education` | POST | requireAuth | `{ entries: EducationEntry[] }` | `{ data: { currentStep: 2 } }` |
| `/api/onboarding/test` | POST | requireAuth | `{ entries: TestEntry[] }` | `{ data: { currentStep: 3 } }` |
| `/api/onboarding/social-links` | POST | requireAuth | `{ entries: SocialLinkEntry[] }` | `{ data: { currentStep: 4 } }` |
| `/api/onboarding/complete` | POST | requireAuth | — | `{ data: { onboardingCompleted: true } }` |
| `/api/agency-onboarding/status` | GET | requireAuth | — | `{ onboarding: boolean, currentStep: number }` |
| `/api/agency-onboarding/info` | POST | requireAuth | `AgencyInfoPayload` | `{ message, currentStep: 1 }` |
| `/api/agency-onboarding/details` | POST | requireAuth | `AgencyDetailsPayload` | `{ message, currentStep: 2 }` |
| `/api/agency-onboarding/complete` | POST | requireAuth | — | `{ message, onboarding: false }` |

Student onboarding routes are guarded by `requirePermission({ scholarshipApplication: ['create'] })` — only the `user` RBAC role passes. Agency accounts cannot hit these endpoints.
