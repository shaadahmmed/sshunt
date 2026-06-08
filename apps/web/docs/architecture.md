# Frontend Architecture

Scholarship Hunt is a React SSR application deployed to Cloudflare Workers, serving three distinct roles: **Students** who discover and apply to scholarships, **Agency staff** who manage scholarship postings and review applications, and **Alumni** who consult students via real-time messaging.

---

## System Boundaries

```text
┌─────────────────────────────────────────────────────┐
│                 Cloudflare Workers                   │
│                                                      │
│  ┌───────────────────────────────────────────────┐   │
│  │           TanStack Start (React SSR)          │   │
│  │                                               │   │
│  │  ┌─────────────────┐  ┌─────────────────────┐ │   │
│  │  │ Server Loaders  │  │  Route Components   │ │   │
│  │  │  (beforeLoad,   │  │  (client-hydrated)  │ │   │
│  │  │   loader fns)   │  │                     │ │   │
│  │  └────────┬────────┘  └──────────┬──────────┘ │   │
│  │           └──────────────────────┘            │   │
│  │                      │                        │   │
│  │                      ▼                        │   │
│  │        ┌─────────────────────────┐            │   │
│  │        │      TanStack Query     │            │   │
│  │        │  (prefetch + hydrate)   │            │   │
│  │        └─────────────────────────┘            │   │
│  └───────────────────────────────────────────────┘   │
└─────────────────────────┬───────────────────────────-┘
                          │  HTTP REST  +  httpOnly session cookie
                          ▼
              Express v5 Backend  (separate origin)
              better-auth at /api/auth/*
              Feature routes at /api/*
```

All data comes from the backend via **axios** — never raw `fetch`. Session state is managed by better-auth; the frontend holds no tokens. Everything flows through the httpOnly cookie set by the backend on sign-in.

---

## Complete Route Map

> Routes prefixed `[planned]` are not yet created and must be built per their feature doc.

### Public

| URL | File | Purpose |
| --- | ---- | ------- |
| `/` | `routes/index.tsx` | Landing page |

### Auth  (`routes/auth.tsx` layout — minimal centered shell)

| URL | File | Purpose |
| --- | ---- | ------- |
| `/auth/login` | `routes/auth/login.tsx` | Email/password sign-in |
| `/auth/signup` | `routes/auth/signup.tsx` | Student registration |
| `/auth/agency-signup` | `routes/auth/agency-signup.tsx` | Agency registration |
| `/auth/verify-email` | `routes/auth/verify-email.tsx` | Post-signup verification prompt |
| `/auth/forgot-password` | `routes/auth/forgot-password.tsx` | Request reset email |
| `/auth/reset-password` | `routes/auth/reset-password.tsx` | Set new password via token |
| `/auth/-social-login` | `routes/auth/-social-login.tsx` | OAuth callback handler |

### Student Protected  (`routes/_protected.tsx` auth guard — pathless)

| URL | File | Purpose |
| --- | ---- | ------- |
| `/home` | `routes/_protected/home.tsx` | Student home dashboard |
| `/onboarding` | `routes/_protected/onboarding.tsx` | 4-step student profile wizard |
| `/agency-onboarding` | `routes/_protected/agency-onboarding.tsx` | 2-step agency setup wizard |
| `/scholarships` | `routes/_protected/scholarships/index.tsx` | [planned] Browse scholarships |
| `/scholarships/$id` | `routes/_protected/scholarships/$id.tsx` | [planned] Scholarship detail + apply |
| `/applications` | `routes/_protected/applications/index.tsx` | [planned] Student application tracker |
| `/profile` | `routes/_protected/profile.tsx` | [planned] Student profile view + edit |

### Agency  (`routes/agency.tsx` layout — sidebar shell, org-member only)

| URL | File | Purpose |
| --- | ---- | ------- |
| `/agency/dashboard` | `routes/agency/dashboard.tsx` | Stats overview |
| `/agency/scholarships` | `routes/agency/scholarships/index.tsx` | [planned] Scholarship list |
| `/agency/scholarships/create` | `routes/agency/scholarships/create.tsx` | [planned] Create scholarship |
| `/agency/scholarships/$id` | `routes/agency/scholarships/$id.tsx` | [planned] Scholarship detail / manage |
| `/agency/applications` | `routes/agency/applications/index.tsx` | [planned] Review all applications |
| `/agency/messages` | `routes/agency/messages.tsx` | Agency/team messaging |
| `/agency/profile` | `routes/agency/profile.tsx` | Agency profile + settings |

> **Stale routes to remove:** `routes/scholarship-post.tsx`, `routes/auth/ScholarshipForm.tsx`, `routes/agency/edit/$id.tsx`, `routes/agency/scholarship/` (old nesting). These are duplicates or incorrectly placed.

---

## Layout Tree

TanStack Router composes layouts via file nesting. Pathless layouts (`_prefix`) add behavior without contributing a URL segment.

```text
__root.tsx                       ← ThemeProvider, Toaster, QueryDevtools
│
├── index.tsx                    → /
│
├── auth.tsx                     ← centered auth shell (no URL segment)
│   ├── auth/login.tsx           → /auth/login
│   ├── auth/signup.tsx          → /auth/signup
│   ├── auth/agency-signup.tsx   → /auth/agency-signup
│   ├── auth/verify-email.tsx    → /auth/verify-email
│   ├── auth/forgot-password.tsx → /auth/forgot-password
│   ├── auth/reset-password.tsx  → /auth/reset-password
│   └── auth/-social-login.tsx   → /auth/-social-login
│
├── _protected.tsx               ← auth guard (redirects if no session / unverified)
│   ├── _protected/home.tsx                      → /home
│   ├── _protected/onboarding.tsx                → /onboarding
│   ├── _protected/agency-onboarding.tsx         → /agency-onboarding
│   ├── _protected/scholarships/index.tsx        → /scholarships
│   ├── _protected/scholarships/$id.tsx          → /scholarships/:id
│   ├── _protected/applications/index.tsx        → /applications
│   └── _protected/profile.tsx                   → /profile
│
└── agency.tsx                   ← agency sidebar shell
    ├── agency/dashboard.tsx                     → /agency/dashboard
    ├── agency/scholarships/index.tsx            → /agency/scholarships
    ├── agency/scholarships/create.tsx           → /agency/scholarships/create
    ├── agency/scholarships/$id.tsx              → /agency/scholarships/:id
    ├── agency/applications/index.tsx            → /agency/applications
    ├── agency/messages.tsx                      → /agency/messages
    └── agency/profile.tsx                       → /agency/profile
```

---

## Auth Model

### Session

Auth state is managed by better-auth. The frontend singleton lives at `src/lib/auth-client.ts`:

```ts
import { authClient } from "#/lib/auth-client"

const { data: session } = authClient.useSession()
const user = session?.user     // null when signed out
```

The backend sets an httpOnly session cookie on sign-in. All API calls send `withCredentials: true` (via axios defaults or per-call). There are no JWT tokens in localStorage.

### Plugins active on the client

| Plugin | Purpose |
| ------ | ------- |
| `usernameClient()` | Username field on the user object |
| `adminClient()` | Admin panel access |
| `inferAdditionalFields({ user: { onboarding: boolean } })` | Exposes `user.onboarding` flag |
| `organizationClient()` | **Must be added** — required for agency org membership |

> `organizationClient()` is not yet wired into `auth-client.ts`. It must be added before any agency org features work.

### Email Verification

`requireEmailVerification: true` is set on the backend. A user without a verified email will be blocked by `requireAuth` on every protected endpoint. The `_protected.tsx` guard must check `session.user.emailVerified` and redirect to `/auth/verify-email` if false.

### Onboarding Flag

`user.onboarding: true` means onboarding is **not yet complete**. `false` means it is done.

- Student landing after sign-in: if `user.onboarding === true` → redirect to `/onboarding`
- Agency landing after sign-in: if `user.onboarding === true` → redirect to `/agency-onboarding`
- The onboarding routes themselves guard the reverse: if `user.onboarding === false` → redirect to `/home` or `/agency/dashboard`

---

## Role + Permission Matrix

Roles are resolved server-side by `requirePermission` middleware. Agency staff roles (`agency-moderator`, `agency-admin`) come from the user's organization membership record; the global `user.role` field holds `user` (student) or `admin`.

| Permission | `user` | `agency-moderator` | `agency-admin` | `admin` |
| --------------------------------- | :----: | :----------------: | :------------: | :-----: |
| `scholarship.read` | ✓ | ✓ | ✓ | ✓ |
| `scholarship.create` | — | ✓ | ✓ | ✓ |
| `scholarship.update` | — | ✓ | ✓ | ✓ |
| `scholarship.delete` | — | — | ✓ | ✓ |
| `scholarship.publish` | — | — | ✓ | ✓ |
| `scholarship.close` | — | — | ✓ | ✓ |
| `scholarshipApplication.create` | ✓ | — | — | ✓ |
| `scholarshipApplication.read` | ✓ | ✓ | ✓ | ✓ |
| `scholarshipApplication.update` | — | ✓ | ✓ | ✓ |
| `scholarshipApplication.request-document` | — | — | ✓ | ✓ |
| `agency.read` | — | ✓ | ✓ | ✓ |
| `agency.update` | — | — | ✓ | ✓ |
| `agency.verify` | — | — | — | ✓ |
| `team.invite` | — | — | ✓ | ✓ |
| `team.remove` | — | — | ✓ | ✓ |
| `user.read / update / ban` | — | — | — | ✓ |

**Frontend implication:** the agency layout route (`agency.tsx`) must verify that the signed-in user holds an active organization membership before rendering the sidebar shell. Users with `role: "user"` should never reach `/agency/*`.

---

## Data Fetching

### Pattern

Every feature has exactly one file in `src/queries/` with three named exports:

```ts
// src/queries/scholarship.ts

export const scholarshipKeys = {
  all: ["scholarships"] as const,
  agencyList: (filters?: AgencyScholarshipFilters) =>
    [...scholarshipKeys.all, "agency-list", filters] as const,
  studentList: (filters?: StudentScholarshipFilters) =>
    [...scholarshipKeys.all, "student-list", filters] as const,
  detail: (id: string) => [...scholarshipKeys.all, "detail", id] as const,
  stats: () => [...scholarshipKeys.all, "stats"] as const,
  applications: (id: string) => [...scholarshipKeys.all, "applications", id] as const,
}

export const scholarshipApi = {
  // agency
  create: (data: CreateScholarshipInput) =>
    axios.post(`${base}/api/scholarship`, data, { withCredentials: true }).then(r => r.data),
  agencyList: (filters?: AgencyScholarshipFilters) =>
    axios.get(`${base}/api/scholarship`, { params: filters, withCredentials: true }).then(r => r.data),
  getById: (id: string) =>
    axios.get(`${base}/api/scholarship/${id}`, { withCredentials: true }).then(r => r.data),
  update: (id: string, data: UpdateScholarshipInput) =>
    axios.patch(`${base}/api/scholarship/${id}`, data, { withCredentials: true }).then(r => r.data),
  publish: (id: string) =>
    axios.patch(`${base}/api/scholarship/${id}/publish`, {}, { withCredentials: true }).then(r => r.data),
  close: (id: string) =>
    axios.patch(`${base}/api/scholarship/${id}/close`, {}, { withCredentials: true }).then(r => r.data),
  delete: (id: string) =>
    axios.delete(`${base}/api/scholarship/${id}`, { withCredentials: true }).then(r => r.data),
  stats: () =>
    axios.get(`${base}/api/scholarship/stats`, { withCredentials: true }).then(r => r.data),
  // student browse
  studentList: (filters?: StudentScholarshipFilters) =>
    axios.get(`${base}/api/scholarships`, { params: filters, withCredentials: true }).then(r => r.data),
  studentGetById: (id: string) =>
    axios.get(`${base}/api/scholarships/${id}`, { withCredentials: true }).then(r => r.data),
  apply: (scholarshipId: string, data: ApplyInput) =>
    axios.post(`${base}/api/scholarships/${scholarshipId}/apply`, data, { withCredentials: true }).then(r => r.data),
}

export const scholarshipQueries = {
  agencyList: (filters?: AgencyScholarshipFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.agencyList(filters),
      queryFn: () => scholarshipApi.agencyList(filters),
    }),
  studentList: (filters?: StudentScholarshipFilters) =>
    queryOptions({
      queryKey: scholarshipKeys.studentList(filters),
      queryFn: () => scholarshipApi.studentList(filters),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: scholarshipKeys.detail(id),
      queryFn: () => scholarshipApi.getById(id),
    }),
  stats: () =>
    queryOptions({
      queryKey: scholarshipKeys.stats(),
      queryFn: () => scholarshipApi.stats(),
    }),
}
```

### All Query Files

| File | Domain |
| ---- | ------ |
| `queries/scholarship.ts` | Agency scholarship CRUD + student browse + apply |
| `queries/application.ts` | Student application tracker + agency review |
| `queries/onboarding.ts` | Student onboarding steps + agency onboarding steps |
| `queries/agency.ts` | Agency profile get/update |
| `queries/user.ts` | Student profile + education + tests + social links |
| `queries/notification.ts` | Notification list + mark-read (future — no backend route yet) |
| `queries/chat.ts` | Conversations + messages (future — no backend route yet) |

### Loaders (no waterfall)

Route loaders run server-side before the component renders. Use `ensureQueryData` to fill the cache before hydration:

```ts
export const Route = createFileRoute("/agency/scholarships")({
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(scholarshipQueries.agencyList()),
  component: ScholarshipsPage,
})

function ScholarshipsPage() {
  // data is already in cache — no loading spinner on first paint
  const { data } = useSuspenseQuery(scholarshipQueries.agencyList())
}
```

### Mutations

Call `<ft>Api` directly in `mutationFn`. Invalidate the affected key on success:

```ts
const mutation = useMutation({
  mutationFn: (payload: CreateScholarshipInput) => scholarshipApi.create(payload),
  onSuccess: () =>
    queryClient.invalidateQueries({ queryKey: scholarshipKeys.all }),
})
```

---

## Shared TypeScript Types

All types live in `src/lib/types.ts`. Derive from the DB schema — never from mock data.

### Scholarships

```ts
type ScholarshipType   = "internal" | "external"
type ScholarshipStatus = "draft" | "published" | "closed"
type DegreeLevel       = "undergraduate" | "postgraduate" | "phd" | "diploma" | "certificate"
type Gender            = "male" | "female" | "any"

interface ScholarshipStep {
  id: string
  scholarshipId: string
  stepOrder: number
  title: string
  description: string | null
  requiresDocument: boolean
}

interface Scholarship {
  id: string
  agencyId: string
  title: string
  description: string
  type: ScholarshipType
  status: ScholarshipStatus
  amount: string | null
  currency: string | null
  deadline: string | null        // ISO date YYYY-MM-DD
  country: string | null
  fieldOfStudy: string | null
  degreeLevel: DegreeLevel | null
  gender: Gender
  minGpa: string | null
  maxGpa: string | null
  minAge: number | null
  maxAge: number | null
  nationality: string | null
  financialNeed: boolean
  maxApplicants: number | null
  createdAt: string
  updatedAt: string
  steps?: ScholarshipStep[]
}
```

### Applications

```ts
type ApplicationStatus     = "pending" | "in_review" | "accepted" | "rejected"
type StepProgressStatus    = "pending" | "in_review" | "awaiting_document" | "approved" | "rejected"

interface ApplicationStepProgress {
  id: string
  applicationId: string
  stepOrder: number
  status: StepProgressStatus
  reviewerNote: string | null
}

interface ApplicationDocument {
  id: string
  applicationId: string
  stepOrder: number
  cloudinaryUrl: string
  documentLabel: string | null
}

interface Application {
  id: string
  scholarshipId: string
  userId: string
  status: ApplicationStatus
  currentStepOrder: number
  documentsUrl: string | null
  createdAt: string
  updatedAt: string
  stepProgress?: ApplicationStepProgress[]
  documents?: ApplicationDocument[]
}
```

> **Status note:** The DB enum uses `in_review`; the API review payload uses `under_review`. Resolve server-side — the frontend should always send the string the backend API schema expects. Confirm with backend before finalizing.

### Users

```ts
type UserGender  = "male" | "female" | "other"

interface UserProfile {
  id: string
  userId: string
  avatarUrl: string | null
  dateOfBirth: string | null     // ISO date
  gender: UserGender | null
  nationality: string | null
  gpa: string | null
  degreeLevel: DegreeLevel | null
  fieldOfStudy: string | null
  bio: string | null
  isAlumni: boolean
  onboardingCompleted: boolean
}

interface UserEducation {
  id: string
  userId: string
  currentLevel: string
  institution: string | null
  subject: string | null
  gpa: string | null
  passingYear: number | null
  isCurrentlyStudying: boolean
}

interface UserTestScore {
  id: string
  userId: string
  testName: string
  score: string | null
  maxScore: string | null
}

interface UserSocialLink {
  id: string
  userId: string
  platform: string
  url: string
}
```

### Agency

```ts
type AgencyStatus = "pending" | "approved" | "rejected" | "suspended"

interface Agency {
  id: string
  orgId: string
  name: string
  description: string | null
  websiteUrl: string | null
  logoUrl: string | null
  status: AgencyStatus
  createdAt: string
  updatedAt: string
}
```

### Chat + Notifications  (DB schema exists — no backend routes yet)

```ts
interface Conversation {
  id: string
  alumniId: string
  studentId: string
  createdAt: string
  updatedAt: string
}

interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string | null
  fileUrl: string | null
  fileName: string | null
  fileType: string | null
  createdAt: string
}

interface Notification {
  id: string
  userId: string
  type: string
  title: string
  body: string
  isRead: boolean
  metadata: Record<string, unknown>
  createdAt: string
}
```

---

## Forms

All forms use **TanStack Form** + **Zod**. Never use controlled `useState` for form fields.

```ts
import { useForm } from "@tanstack/react-form"
import { z } from "zod"

const schema = z.object({
  title: z.string().min(3, "Title is required"),
  amount: z.coerce.number().positive().optional(),
})

const form = useForm({
  defaultValues: { title: "", amount: undefined },
  validators: { onChange: schema },
  onSubmit: async ({ value }) => {
    await scholarshipApi.create(value)
  },
})
```

Reusable field components live in `src/components/form/`. Use them — no ad-hoc form field markup in page components.

---

## Animation Conventions

All animations use **Motion** — imported from `"motion/react"` (Framer Motion v11+).

Install: `pnpm add motion`

### Standard patterns

#### Page / section fade-in

```tsx
<motion.div
  initial={{ opacity: 0, y: 16 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
>
  {children}
</motion.div>
```

#### Card grid stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } }
const item      = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } }

<motion.div variants={container} initial="hidden" animate="show" className="grid ...">
  {items.map(i => <motion.div key={i.id} variants={item}><Card /></motion.div>)}
</motion.div>
```

#### Modal / drawer entrance (spring)

```tsx
<AnimatePresence>
  {open && (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 16 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
    >
      {content}
    </motion.div>
  )}
</AnimatePresence>
```

#### Multi-step slide (forms / wizards)

```tsx
const [direction, setDirection] = useState(1)  // 1 = forward, -1 = back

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
    initial="enter" animate="center" exit="exit"
    transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
  >
    {stepContent}
  </motion.div>
</AnimatePresence>
```

#### List add / remove (layout animation)

```tsx
<AnimatePresence>
  {items.map(item => (
    <motion.div
      key={item.id}
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.22 }}
    />
  ))}
</AnimatePresence>
```

---

## i18n (Paraglide)

Message files live in `messages/en.json` and `messages/bn.json`. The Vite plugin compiles them to `src/paraglide/` at build time — **never edit `src/paraglide/` directly**.

```ts
import * as m from "#/paraglide/messages"

<p>{m.hero_title()}</p>
```

Keys use `snake_case`. Add every new string to both locale files simultaneously.

---

## Component Organization

```text
src/components/
├── ui/            shadcn/ui primitives — never edit; wrap or extend instead
├── layout/        Shared shell pieces (Sidebar, AgencyLayout, TopNav, etc.)
├── landing/       Landing page sections
├── scholarship/   Scholarship display components (ScholarshipCard, StepBadge, etc.)
└── form/          Reusable form field wrappers (FieldInput, FieldSelect, etc.)

src/features/      Feature-scoped components too large for routes but not generic enough for components/
src/hooks/         Custom React hooks
src/queries/       All API + query logic (one file per feature)
src/lib/
├── auth-client.ts auth singleton
├── api.ts         (legacy — migrate to queries/) 
├── utils.ts       cn(), formatDate(), etc.
└── types.ts       All shared TypeScript interfaces
```

Rules:

- `src/components/ui/` — presentational only, no business logic, no API calls
- `src/queries/` — all axios calls live here, nowhere else
- `src/features/` — components that own a specific domain slice (e.g. a complex scholarship card with apply button)
- Route components own page-level composition; they import from `components/`, `features/`, and `queries/`

---

## Route Guards

### `_protected.tsx`

Runs `beforeLoad` before every student-facing protected route:

```ts
beforeLoad: async ({ context }) => {
  const session = await context.queryClient.ensureQueryData(sessionQuery)
  if (!session) throw redirect({ to: "/auth/login" })
  if (!session.user.emailVerified) throw redirect({ to: "/auth/verify-email" })
}
```

### `agency.tsx`

Additionally checks org membership:

```ts
beforeLoad: async ({ context }) => {
  const session = await context.queryClient.ensureQueryData(sessionQuery)
  if (!session) throw redirect({ to: "/auth/login" })
  const membership = await context.queryClient.ensureQueryData(orgMembershipQuery)
  if (!membership) throw redirect({ to: "/home" })
}
```

### Onboarding gates

Individual onboarding routes guard both directions:

```ts
// routes/_protected/onboarding.tsx
beforeLoad: async ({ context }) => {
  const session = await context.queryClient.ensureQueryData(sessionQuery)
  if (!session.user.onboarding) throw redirect({ to: "/home" })
}

// routes/_protected/home.tsx
beforeLoad: async ({ context }) => {
  const session = await context.queryClient.ensureQueryData(sessionQuery)
  if (session.user.onboarding) throw redirect({ to: "/onboarding" })
}
```

---

## Environment Variables

Validated at startup by `src/env.ts` via `@t3-oss/env-core`. App throws on missing vars — no silent failures.

| Variable | Side | Purpose |
| -------- | ---- | ------- |
| `VITE_APP_BASE_URL` | client | Backend API base URL (e.g. `https://api.sshunt.com`) |
| `VITE_APP_CLIENT_URL` | client | Frontend public URL |
| `VITE_APP_TITLE` | client | App name shown in UI (optional) |
| `JWT_SECRET` | server | Server-side JWT verification (Cloudflare Worker only) |

All client vars must be prefixed `VITE_`. Server vars are stripped from the browser bundle.

---

## Code Conventions

| Rule | Detail |
| ---- | ------ |
| Path alias | `#/*` → `src/*`. Always use `#/` — never relative cross-feature imports |
| Formatter | Biome — tabs, double quotes. Run `pnpm check` before committing |
| No `any` | Use `unknown` + narrowing, or proper generic types |
| Component files | `.tsx`. Utility/hook files: `.ts` |
| One default export | Per file — the component or hook |
| Route components | Named after the page: `DashboardPage`, not `Component` |
| Auto-generated | Never edit `src/routeTree.gen.ts` or anything in `src/paraglide/` |
| Mock data | `src/lib/mock-data.ts` — temporary; replace per feature doc as each phase is built |
| No `Co-Authored-By` | Never add co-author trailers to commits |
| Git | Never run `git add / commit / push` automatically — only on explicit user instruction |
