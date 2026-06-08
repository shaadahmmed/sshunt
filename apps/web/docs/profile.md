# Profile

Student's own profile page at `/profile`. Displays the full profile assembled from `userProfiles`, `userEducation`, `userTests`, and `userSocialLinks`, and lets the student update each section independently via four separate PATCH endpoints.

---

## TypeScript Types

Derived from `getUserProfile` service return and the four update schemas:

```ts
type Gender = "male" | "female" | "other" | "prefer_not_to_say"
type DegreeLevel = "diploma" | "bachelor" | "master" | "phd" | "other"

interface EducationEntry {
  id: string
  currentLevel: string | null
  institution: string
  subject: string | null
  gpa: string | null        // decimal stored as string, e.g. "3.75"
  passingYear: number | null
  isCurrentlyStudying: boolean
}

interface TestEntry {
  id: string
  testName: string          // unique per user, e.g. "IELTS", "SAT"
  score: string | null      // stored as string for flexibility, e.g. "7.5"
  maxScore: string | null
}

interface SocialLinkEntry {
  id: string
  platform: string          // unique per user, e.g. "linkedin", "github"
  url: string
}

interface UserProfile {
  // from auth.user
  id: string
  name: string
  email: string
  image: string | null
  username: string | null
  role: string

  // from userProfiles (null if onboarding not completed)
  avatarUrl: string | null
  bio: string | null
  dateOfBirth: string | null   // ISO date string "YYYY-MM-DD"
  gender: Gender | null
  nationality: string | null
  gpa: string | null           // overall profile GPA used for recommendations
  degreeLevel: DegreeLevel | null
  fieldOfStudy: string | null
  isAlumni: boolean

  // joined sub-tables
  educations: EducationEntry[]
  tests: TestEntry[]
  socialLinks: SocialLinkEntry[]
}

// PATCH /api/user/profile body — all optional
interface ProfileUpdateInput {
  avatarUrl?: string
  bio?: string
  dateOfBirth?: string        // "YYYY-MM-DD"
  gender?: Gender
  nationality?: string
  gpa?: string
  degreeLevel?: DegreeLevel
  fieldOfStudy?: string
}

// PATCH /api/user/education body — full replace
interface EducationUpdateInput {
  entries: Omit<EducationEntry, "id">[]
}

// PATCH /api/user/tests body — upsert by testName
interface TestsUpdateInput {
  entries: Omit<TestEntry, "id">[]
}

// PATCH /api/user/social-links body — upsert by platform
interface SocialLinksUpdateInput {
  entries: Omit<SocialLinkEntry, "id">[]
}
```

---

## `queries/user.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type {
  UserProfile,
  ProfileUpdateInput,
  EducationUpdateInput,
  TestsUpdateInput,
  SocialLinksUpdateInput,
} from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const userKeys = {
  all: ["user"] as const,
  profile: () => [...userKeys.all, "profile"] as const,
}

export const userApi = {
  getProfile: (): Promise<UserProfile> =>
    axios
      .get(`${base}/api/user/profile`, { withCredentials: true })
      .then((r) => r.data),

  updateProfile: (data: ProfileUpdateInput): Promise<UserProfile> =>
    axios
      .patch(`${base}/api/user/profile`, data, { withCredentials: true })
      .then((r) => r.data),

  updateEducation: (data: EducationUpdateInput): Promise<EducationEntry[]> =>
    axios
      .patch(`${base}/api/user/education`, data, { withCredentials: true })
      .then((r) => r.data),

  updateTests: (data: TestsUpdateInput): Promise<TestEntry[]> =>
    axios
      .patch(`${base}/api/user/tests`, data, { withCredentials: true })
      .then((r) => r.data),

  updateSocialLinks: (data: SocialLinksUpdateInput): Promise<SocialLinkEntry[]> =>
    axios
      .patch(`${base}/api/user/social-links`, data, { withCredentials: true })
      .then((r) => r.data),
}

export const userQueries = {
  profile: () =>
    queryOptions({
      queryKey: userKeys.profile(),
      queryFn: userApi.getProfile,
    }),
}
```

---

## Route

```ts
// src/routes/_protected/profile.tsx
import { createFileRoute } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { userQueries, userKeys, userApi } from "#/queries/user"

export const Route = createFileRoute("/_protected/profile")({
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData(userQueries.profile()),
  component: ProfilePage,
})
```

---

## Layout

The page is a single scrollable column divided into four independently-editable sections. Each section has an "Edit" button that opens an inline edit state (not a separate page).

```text
┌──────────────────────────────────────────────────────────────────────┐
│  My Profile                                                          │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [avatar — 72px]  [Name]                             [Edit]   │  │
│  │                   [email · username]                           │  │
│  │                   [bio — if set]                               │  │
│  │                                                                │  │
│  │  Nationality  Gender  Date of birth  GPA  Degree  Field       │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Education                                               [Edit]      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [Institution]  [Subject]  GPA: X.XX  [Year]  [● Current]    │  │
│  │  ...                                                           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Test Scores                                             [Edit]      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  IELTS  7.5 / 9.0                                             │  │
│  │  SAT    1450 / 1600                                           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Social Links                                            [Edit]      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  linkedin  →  https://linkedin.com/in/...                     │  │
│  │  github    →  https://github.com/...                          │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Sections

### Core Profile

Displays fields from `UserProfile`. Shows `avatarUrl` (or a fallback initials avatar using `name`), `name`, `email`, `username`, and `bio`, plus a grid of personal/academic attributes.

| Field | Source | Format |
| ----- | ------ | ------ |
| Avatar | `profile.avatarUrl` — fallback: initials from `profile.name` | 72 px rounded |
| Name | `profile.name` | — |
| Email | `profile.email` | — |
| Username | `profile.username` | shown when set |
| Bio | `profile.bio` | shown when set |
| Nationality | `profile.nationality` | shown when set |
| Gender | `profile.gender` | `"prefer_not_to_say"` → "Prefer not to say" |
| Date of birth | `profile.dateOfBirth` | formatted `DD MMM YYYY` |
| GPA | `profile.gpa` | `"3.75"` → `3.75 / 4.00` |
| Degree level | `profile.degreeLevel` | `"bachelor"` → `"Bachelor's"` |
| Field of study | `profile.fieldOfStudy` | — |

**Edit form** (inline, opened by the Edit button):

Uses TanStack Form with Zod validation. All fields optional:

```tsx
const form = useForm({
  defaultValues: {
    avatarUrl: profile.avatarUrl ?? "",
    bio: profile.bio ?? "",
    nationality: profile.nationality ?? "",
    gender: profile.gender ?? "",
    dateOfBirth: profile.dateOfBirth ?? "",
    gpa: profile.gpa ?? "",
    degreeLevel: profile.degreeLevel ?? "",
    fieldOfStudy: profile.fieldOfStudy ?? "",
  },
  onSubmit: async ({ value }) => {
    await profileMutation.mutateAsync(value)
  },
})

const profileMutation = useMutation({
  mutationFn: (data: ProfileUpdateInput) => userApi.updateProfile(data),
  onSuccess: (updated) => {
    queryClient.setQueryData(userKeys.profile(), updated)
    toast.success("Profile updated.")
  },
  onError: (err) => {
    toast.error(err instanceof Error ? err.message : "Something went wrong")
  },
})
```

Avatar upload is **not handled by this endpoint** — `avatarUrl` here is a plain URL string. Avatar upload goes through a separate Cloudinary upload (see [upload flow](#avatar-upload)).

---

### Education History

Displays each row in `profile.educations` as a card or row.

| Field | Source |
| ----- | ------ |
| Institution | `education.institution` |
| Subject | `education.subject` (if set) |
| Current level | `education.currentLevel` (if set) |
| GPA | `education.gpa` (if set) |
| Passing year | `education.passingYear` (if set) |
| Currently studying | `education.isCurrentlyStudying` — shows a "Current" chip |

**Edit form** — the education section uses a **dynamic list** (add/remove rows). On save, the entire `entries` array is sent and the backend replaces all education rows:

```tsx
const educationMutation = useMutation({
  mutationFn: (data: EducationUpdateInput) => userApi.updateEducation(data),
  onSuccess: (newEntries) => {
    queryClient.setQueryData(
      userKeys.profile(),
      (old: UserProfile) => ({ ...old, educations: newEntries }),
    )
    toast.success("Education updated.")
  },
})
```

Submitting an empty `entries: []` deletes all education rows.

---

### Test Scores

Displays each row in `profile.tests` as a table row: test name, score, max score.

Common test names: `"IELTS"`, `"TOEFL"`, `"SAT"`, `"GRE"`, `"GMAT"`, `"Duolingo"`. The field is free-text so any name is valid.

**Edit form** — dynamic list. On save the backend upserts by `(userId, testName)` — updating the score if the name already exists, inserting if new. Rows deleted from the list are not removed server-side by this endpoint (there is no delete endpoint for individual tests — see Known Backend Gaps).

```tsx
const testsMutation = useMutation({
  mutationFn: (data: TestsUpdateInput) => userApi.updateTests(data),
  onSuccess: (newTests) => {
    queryClient.setQueryData(
      userKeys.profile(),
      (old: UserProfile) => ({ ...old, tests: newTests }),
    )
    toast.success("Test scores updated.")
  },
})
```

---

### Social Links

Displays each row in `profile.socialLinks` as platform name + URL. Common platforms: `"linkedin"`, `"github"`, `"twitter"`, `"portfolio"`.

**Edit form** — dynamic list. On save the backend upserts by `(userId, platform)`. Same upsert-only behaviour as tests (no delete).

```tsx
const socialMutation = useMutation({
  mutationFn: (data: SocialLinksUpdateInput) => userApi.updateSocialLinks(data),
  onSuccess: (newLinks) => {
    queryClient.setQueryData(
      userKeys.profile(),
      (old: UserProfile) => ({ ...old, socialLinks: newLinks }),
    )
    toast.success("Social links updated.")
  },
})
```

---

## Avatar Upload

`PATCH /api/user/profile` accepts a plain URL string in `avatarUrl`. To upload a new avatar image the client must:

1. Upload the file directly to Cloudinary via the upload endpoint (or use a signed upload preset).
2. Take the resulting Cloudinary URL.
3. Call `userApi.updateProfile({ avatarUrl: cloudinaryUrl })`.

The backend does not expose a dedicated avatar upload endpoint. The generic `POST /api/upload` (if wired) or Cloudinary's direct-upload SDK are the options.

---

## Animation Plan

### Section entrance — stagger

```tsx
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
}

<motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-6">
  <motion.div variants={item}><CoreProfileCard /></motion.div>
  <motion.div variants={item}><EducationCard /></motion.div>
  <motion.div variants={item}><TestScoresCard /></motion.div>
  <motion.div variants={item}><SocialLinksCard /></motion.div>
</motion.div>
```

### Edit form — slide-down reveal

Wrap the edit form in a `motion.div` that slides down when the Edit button is clicked:

```tsx
<AnimatePresence>
  {isEditing && (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden"
    >
      {/* form */}
    </motion.div>
  )}
</AnimatePresence>
```

---

## Backend Contract Reference

All endpoints require `requireAuth`.

| Endpoint | Method | Body | Returns | Description |
| -------- | ------ | ---- | ------- | ----------- |
| `/api/user/profile` | `GET` | — | `UserProfile` | Full profile with joined sub-tables |
| `/api/user/profile` | `PATCH` | `ProfileUpdateInput` | `UserProfile` | Upsert profile fields — returns updated full profile |
| `/api/user/education` | `PATCH` | `{ entries }` | `EducationEntry[]` | **Full replace** — deletes all rows then inserts new entries |
| `/api/user/tests` | `PATCH` | `{ entries }` | `TestEntry[]` | Upsert by `(userId, testName)` — existing names are updated, new names inserted |
| `/api/user/social-links` | `PATCH` | `{ entries }` | `SocialLinkEntry[]` | Upsert by `(userId, platform)` |

**Schema notes:**

- `userProfiles.gpa` — `decimal(3, 2)` — the overall profile GPA used by the recommendations engine. Separate from per-education-row GPA.
- `userEducation.gpa` — `decimal(4, 2)` — the GPA for a specific education record.
- `userTests.score` / `userTests.maxScore` — stored as `varchar`, not numeric, to accommodate scores like `"Band 7.5"` (IELTS) alongside integer scores.
- `userSocialLinks` unique constraint on `(userId, platform)` — submitting the same platform twice in one `entries` array will cause a DB error. Deduplicate client-side before sending.

---

## Known Backend Gaps

1. **No delete for individual tests or social links** — The `PATCH /api/user/tests` and `PATCH /api/user/social-links` endpoints upsert only; they do not remove rows absent from the submitted array. To "delete" a test or link, the UI must re-submit the full list minus the removed item. This is the correct pattern to use.

2. **No dedicated avatar upload endpoint** — There is no `POST /api/user/avatar`. The client must upload to Cloudinary separately and then patch the resulting URL. The `upload.service.ts` module exists in the backend but whether it is wired to a route accessible to users is unconfirmed — check `app.ts` before relying on it.

3. **No username update endpoint** — `username` is set by better-auth at signup and is not included in `UserProfileUpdateSchema`. There is no exposed endpoint to change it post-signup.
