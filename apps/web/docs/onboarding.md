# Onboarding

Two wizard flows run after signup. Both live under `routes/_protected/` (auth guard already covers them). Both use TanStack Form + Zod, axios via `queries/onboarding.ts`, and animated step transitions.

| Route | Steps | Ends at |
| ----- | ----- | ------- |
| `/onboarding` | 4 — Profile, Education, Tests, Social Links | `/home` |
| `/agency-onboarding` | 2 — Agency Info, Details | `/agency/dashboard` |

---

## Route Files

### `routes/_protected/onboarding.tsx`

```ts
export const Route = createFileRoute("/_protected/onboarding")({
  beforeLoad: async ({ context }) => {
    const result = await context.queryClient.ensureQueryData(authQueries.session())
    const session = result?.data
    if (!session) throw redirect({ to: "/auth/login" })
    // onboarding: true = NOT yet complete; onboarding: false = done
    if (!session.user.onboarding) throw redirect({ to: "/home" })
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(onboardingQueries.studentStatus()),
  component: OnboardingPage,
})
```

### `routes/_protected/agency-onboarding.tsx`

```ts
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

The loader prefetches `currentStep` from the server so the wizard resumes at the right step on refresh (see [Step Resume](#step-resume)).

---

## Query File

```ts
// src/queries/onboarding.ts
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
    queryOptions({
      queryKey: onboardingKeys.studentStatus(),
      queryFn: () => onboardingApi.getStudentStatus(),
    }),
  agencyStatus: () =>
    queryOptions({
      queryKey: onboardingKeys.agencyStatus(),
      queryFn: () => onboardingApi.getAgencyStatus(),
    }),
}
```

---

## TypeScript Types

```ts
// src/lib/types.ts (add to existing file)

export type GenderValue = "male" | "female" | "other" | "prefer_not_to_say"
export type EducationLevel =
  | "ssc" | "hsc" | "o-level" | "a-level"
  | "undergraduate" | "postgraduate" | "phd"
export type SocialPlatform =
  | "linkedin" | "github" | "twitter" | "portfolio" | "facebook" | "other"

export interface ProfileStepPayload {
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

---

## Zod Schemas

```ts
// defined locally in each wizard component

import { z } from "zod"

// ── Student ──────────────────────────────────────────────────────────────────

export const profileSchema = z.object({
  bio: z.string().max(500, "Bio must be under 500 characters").optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
  nationality: z.string().max(100).optional(),
})

export const educationEntrySchema = z.object({
  currentLevel: z
    .enum(["ssc", "hsc", "o-level", "a-level", "undergraduate", "postgraduate", "phd"])
    .optional(),
  institution: z.string().min(1, "Institution name is required"),
  subject: z.string().optional(),
  gpa: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid GPA (e.g. 3.85)").optional().or(z.literal("")),
  passingYear: z.number().int().min(1950).max(new Date().getFullYear() + 10).optional().nullable(),
  isCurrentlyStudying: z.boolean().default(false),
})

export const educationSchema = z.object({
  entries: z.array(educationEntrySchema).min(1, "Add at least one education entry"),
})

export const testEntrySchema = z.object({
  testName: z.string().min(1, "Test name is required"),
  score: z.string().optional().or(z.literal("")),
  maxScore: z.string().optional().or(z.literal("")),
})

export const testSchema = z.object({
  entries: z.array(testEntrySchema),
})

export const socialLinkEntrySchema = z.object({
  platform: z.enum(["linkedin", "github", "twitter", "portfolio", "facebook", "other"]),
  url: z.string().url("Enter a valid URL"),
})

export const socialLinksSchema = z.object({
  entries: z.array(socialLinkEntrySchema),
})

// ── Agency ───────────────────────────────────────────────────────────────────

export const agencyInfoSchema = z.object({
  agencyName: z.string().min(2, "Agency name is required"),
  agencyDescription: z.string().min(10, "Description must be at least 10 characters"),
  agencyPhone: z.string().min(7, "Enter a valid phone number"),
  agencyAddress: z.string().min(5, "Address is required"),
  agencyRegistrationNumber: z.string().min(1, "Registration number is required"),
  contactPersonName: z.string().min(2, "Contact person name is required"),
  contactPersonPosition: z.string().min(2, "Position is required"),
  agencyWebsite: z.string().url("Enter a valid URL").optional().or(z.literal("")),
  agencyType: z.string().optional(),
  foundedYear: z.number().int().min(1800).max(new Date().getFullYear()).optional().nullable(),
})

export const agencyDetailsSchema = z.object({
  bio: z.string().max(1000).optional(),
  licenseNumber: z.string().optional(),
})
```

---

## Page Layout

Both wizards share the same outer shell:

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
│  │                                             │    │
│  │  Step heading + subtext                     │    │
│  │  Form fields (animated in/out on step swap) │    │
│  │                                             │    │
│  │  [ Back ]  [ Next / Complete ]              │    │
│  │  Skip link  (optional steps only)           │    │
│  └────────────────────────────────────────────┘    │
└────────────────────────────────────────────────────┘
```

---

## Step Indicator

```text
Completed step:  filled emerald circle, checkmark icon inside
Active step:     filled emerald circle, ring-4 ring-emerald-500/20, step number
Future step:     muted border circle, muted text, step number
Connector line:  completed side → emerald-500 / pending side → border/white-10
```

The indicator is display-only — clicking a dot does nothing. Back button is the only way to return to a previous step.

---

## Form Implementation Pattern

Use TanStack Form for all steps. For fixed-field steps (Profile, Agency Info, Agency Details), bind each field directly. For multi-entry steps (Education, Tests, Social Links), store the entries array as a top-level form field.

```tsx
// Example: education step
import { useForm } from "@tanstack/react-form"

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

Each blank entry gets a `_uid` from `crypto.randomUUID()` at creation time — use this as the React list key, never the array index. Strip `_uid` before sending to the API.

Inline validation errors render from `field.state.meta.errors` below each field.

---

## Step Resume

The server stores `currentStep` using `GREATEST` semantics — it never decrements. The loader prefetches this value and the wizard initialises from it:

```ts
// inside OnboardingPage
const loaderData = Route.useLoaderData()
const [step, setStep] = useState(loaderData?.currentStep ?? 0)
```

If the user refreshes mid-wizard they resume at their furthest-reached step. Back navigation only updates local state — it does not decrement the server value.

---

## Student Wizard — Step Specs

### Step 0 — Profile

All fields are optional. The user can advance with an empty form.

| Field | Component | Notes |
| ----- | --------- | ----- |
| `bio` | `Textarea` min-h-20 | max 500 chars |
| `dateOfBirth` | `Popover` + `Calendar` | mode="single", `captionLayout="dropdown"`, fromYear=1950, toYear=current−5; stored as `"YYYY-MM-DD"` |
| `gender` | `Select` | male / female / other / prefer_not_to_say |
| `nationality` | `Input` | free text |

On Next: `onboardingApi.submitProfile(payload)` — null-coerce empty strings before sending.

---

### Step 1 — Education

Dynamic list. At least one entry is required.

Per-entry fields:

| Field | Component | Required |
| ----- | --------- | -------- |
| `currentLevel` | `Select` | no |
| `institution` | `Input` | **yes** |
| `subject` | `Input` | no |
| `gpa` | `Input type="number" step="0.01"` | no |
| `passingYear` | `Input type="number"` | no |
| `isCurrentlyStudying` | `Checkbox` | no |

Education level options: ssc, hsc, o-level, a-level, undergraduate, postgraduate, phd.

- First entry cannot be removed when it's the only one remaining.
- `isCurrentlyStudying` checked → clears `passingYear`.
- Filter out entries where `institution` is empty before sending.

On Next: `onboardingApi.submitEducation({ entries })`.

No skip — at least one education entry with an institution name is expected.

---

### Step 2 — Tests

Dynamic list. The step is optional.

Per-entry fields:

| Field | Component | Required |
| ----- | --------- | -------- |
| `testName` | `Input` | **yes** |
| `score` | `Input type="number" step="0.01"` | no |
| `maxScore` | `Input type="number" step="0.01"` | no |

- Filter out entries with empty `testName` before sending.

On Next: `onboardingApi.submitTest({ entries })`.

**Skip:** calls `onboardingApi.submitTest({ entries: [] })` and advances.

---

### Step 3 — Social Links

Dynamic list. The step is optional.

Per-entry fields (inline row layout: platform 40% + url flex-1 + remove button):

| Field | Component | Required |
| ----- | --------- | -------- |
| `platform` | `Select` | **yes** |
| `url` | `Input type="url"` | **yes** |

Platforms: linkedin, github, twitter, portfolio, facebook, other.

On Complete:

```ts
await onboardingApi.submitSocialLinks({ entries })
await onboardingApi.completeStudent()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/home" })
```

**Skip:** calls `submitSocialLinks({ entries: [] })` then the same complete sequence above.

---

## Agency Wizard — Step Specs

### Step 0 — Agency Info

Fields marked * are required. Validate with `agencyInfoSchema` before submitting.

| Field | Component | Required |
| ----- | --------- | -------- |
| `agencyName` | `Input` | **yes** * |
| `agencyDescription` | `Textarea` min-h-20 | **yes** * |
| `agencyPhone` | `Input type="tel"` | **yes** * |
| `agencyAddress` | `Input` | **yes** * |
| `agencyRegistrationNumber` | `Input` | **yes** * |
| `contactPersonName` | `Input` | **yes** * |
| `contactPersonPosition` | `Input` | **yes** * |
| `agencyWebsite` | `Input type="url"` | no |
| `agencyType` | `Select` | no |
| `foundedYear` | `Input type="number"` | no |

Agency type options: government, ngo, private, university, foundation, other.

On Next: `onboardingApi.submitAgencyInfo(payload)`. Null-coerce empty optional strings.

---

### Step 1 — Agency Details

Both fields are optional. The step is skippable.

| Field | Component | Notes |
| ----- | --------- | ----- |
| `bio` | `Textarea` min-h-24 | Agency mission and history |
| `licenseNumber` | `Input` | Operating license if applicable |

On Complete:

```ts
await onboardingApi.submitAgencyDetails({ bio, licenseNumber })
await onboardingApi.completeAgency()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/agency/dashboard" })
```

**Skip:** calls `submitAgencyDetails({ bio: null, licenseNumber: null })` then the same complete sequence.

---

## Session Invalidation on Complete

After `completeStudent()` or `completeAgency()`, the server sets `user.onboarding = false`. The TanStack Query session cache still holds the stale session with `onboarding: true`. Without invalidation the auth guard will redirect back to the wizard on the next navigation.

Always invalidate immediately after the complete call, before navigating:

```ts
await onboardingApi.completeStudent()
queryClient.invalidateQueries({ queryKey: authKeys.session })
router.navigate({ to: "/home" })
```

---

## Error Handling

All API errors surface as Sonner toasts:

```ts
try {
  await onboardingApi.submitProfile(payload)
  goForward()
} catch (err) {
  toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.")
}
```

Zod validation errors surface inline below each field from `field.state.meta.errors`. The Next/Complete button stays disabled while the form is submitting (`form.state.isSubmitting`).

---

## Animation Plan (Motion)

### Step transition — directional slide

```tsx
import { AnimatePresence, motion } from "motion/react"

const [direction, setDirection] = useState(1)  // 1 = forward, -1 = backward

const variants = {
  enter:  (d: number) => ({ opacity: 0, x: d * 40 }),
  center: { opacity: 1, x: 0 },
  exit:   (d: number) => ({ opacity: 0, x: d * -40 }),
}

<AnimatePresence mode="wait" custom={direction}>
  <motion.div
    key={step}
    custom={direction}
    variants={variants}
    initial="enter"
    animate="center"
    exit="exit"
    transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
  >
    {stepContent}
  </motion.div>
</AnimatePresence>
```

### Step indicator — connector fill

```tsx
<motion.div
  className="mt-4 h-px flex-1 bg-emerald-500 origin-left"
  initial={{ scaleX: 0 }}
  animate={{ scaleX: i < step ? 1 : 0 }}
  transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
/>
```

### Multi-entry list — item entrance and exit

```tsx
<AnimatePresence>
  {entries.map((entry) => (
    <motion.div
      key={entry._uid}
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.22 }}
    >
      {/* entry card */}
    </motion.div>
  ))}
</AnimatePresence>
```

Use `layout` so the remaining cards reflow smoothly when one is removed.

### Submit button — label ↔ spinner

```tsx
<AnimatePresence mode="wait">
  {isSubmitting ? (
    <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Spinner className="size-4" /> Saving…
    </motion.span>
  ) : (
    <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {nextLabel} <ArrowRight className="size-4" />
    </motion.span>
  )}
</AnimatePresence>
```

### Completion — success state

After the final complete call succeeds, swap the card content to a success state before navigating:

```tsx
{done ? (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
    className="flex flex-col items-center py-8 text-center"
  >
    <motion.div
      initial={{ scale: 0, rotate: -20 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
      className="mb-5 flex size-16 items-center justify-center rounded-full bg-emerald-500/10"
    >
      <CheckCircle2 className="size-8 text-emerald-400" />
    </motion.div>
    <h2 className="font-bold font-heading text-xl">You're all set!</h2>
    <p className="mt-1 text-muted-foreground text-sm">Taking you to your dashboard…</p>
  </motion.div>
) : (
  /* normal step content */
)}
```

Navigate after ~800ms so the animation completes:

```ts
setDone(true)
setTimeout(() => router.navigate({ to: "/home" }), 800)
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Body | Response |
| -------- | ------ | ---- | ---- | -------- |
| `/api/onboarding/status` | GET | user role | — | `{ onboarding: boolean, currentStep: number }` |
| `/api/onboarding/profile` | POST | user role | `ProfileStepPayload` | `{ message, currentStep: 1 }` |
| `/api/onboarding/education` | POST | user role | `{ entries: EducationEntry[] }` | `{ message, currentStep: 2 }` |
| `/api/onboarding/test` | POST | user role | `{ entries: TestEntry[] }` | `{ message, currentStep: 3 }` |
| `/api/onboarding/social-links` | POST | user role | `{ entries: SocialLinkEntry[] }` | `{ message, currentStep: 4 }` |
| `/api/onboarding/complete` | POST | user role | — | `{ message, onboarding: false }` |
| `/api/agency-onboarding/status` | GET | any auth | — | `{ onboarding: boolean, currentStep: number }` |
| `/api/agency-onboarding/info` | POST | any auth | `AgencyInfoPayload` | `{ message, currentStep: 1 }` |
| `/api/agency-onboarding/details` | POST | any auth | `AgencyDetailsPayload` | `{ message, currentStep: 2 }` |
| `/api/agency-onboarding/complete` | POST | any auth | — | `{ message, onboarding: false }` |

Student onboarding routes are guarded by `requirePermission({ scholarshipApplication: ['create'] })` — only the `user` RBAC role passes. Agency accounts cannot hit these endpoints.

---

## Deferred / Frontend TODO

**Agency pending state.**
After agency onboarding completes, the agency record has `status: 'pending'` until an admin approves it. The `/agency/dashboard` route must detect this state and render a "Your agency is under review" screen instead of the normal dashboard. The backend sets `user.role = 'agency'` immediately on onboarding completion — the pending check must read `agencies.status` separately (e.g. via `GET /api/agency/profile` which returns the full agency row including `status`).
