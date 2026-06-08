# Alumni

## Overview

Alumni are students whose scholarship application was **accepted at all steps**. They are automatically marked when the final application step is approved — there is no manual process.

Alumni act as **peer consultants**. Any authenticated, onboarded student can browse the alumni directory and initiate a real-time chat conversation with them (see [chat.md](./chat.md)).

---

## How a Student Becomes Alumni

There is no separate alumni table. Alumni status is a flag on the existing profile:

```
user_profiles.is_alumni = true
```

Set in one place only — the application service when the last step is approved. See [applications.md](./applications.md#alumni-auto-marking-trigger). `is_alumni` is **never** set manually via any API endpoint.

---

## Alumni Profile Fields

Built from fields in `user_profiles` plus their accepted scholarship from `applications`:

| Field               | Source                                      |
| ------------------- | ------------------------------------------- |
| `name`              | `user.name` (better-auth)                   |
| `avatarUrl`         | `user_profiles.avatar_url`                  |
| `bio`               | `user_profiles.bio`                         |
| `degreeLevel`       | `user_profiles.degree_level`                |
| `fieldOfStudy`      | `user_profiles.field_of_study`              |
| `nationality`       | `user_profiles.nationality`                 |
| `acceptedScholarship` | Title of the scholarship they were accepted for |
| `isOnline`          | Live presence from Redis (Socket.io `/chat` namespace) |

---

## API (Backend)

### Presence Tracking

Online status is tracked via the Socket.io `/chat` namespace — no dedicated DB column.

```text
Alumni connects to /chat namespace
  → Redis SET alumni:presence:{userId} = "1"

Alumni disconnects
  → Redis DEL alumni:presence:{userId}
```

`GET /api/alumni` checks Redis for each alumni's presence key and attaches `isOnline: true/false`. If the key is missing, the alumni is offline. No stale `isOnline = true` persists longer than the Socket.io heartbeat interval.

### `GET /api/alumni`

List all alumni.

**Auth:** `requireAuth` + `requireOnboarding`

**Query params:**

| Param          | Type   | Notes                                       |
| -------------- | ------ | ------------------------------------------- |
| `fieldOfStudy` | string | Case-insensitive partial match              |
| `degreeLevel`  | string | Exact match                                 |
| `onlineOnly`   | bool   | `true` — return only currently online alumni|
| `page`         | int    | Default `1`                                 |
| `limit`        | int    | Default `20`, max `50`                      |

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "name": "Jane Doe",
      "avatarUrl": "https://...",
      "bio": "CS grad, now working at a research lab.",
      "degreeLevel": "master",
      "fieldOfStudy": "Computer Science",
      "nationality": "Bangladeshi",
      "acceptedScholarship": "Global STEM Scholarship 2025",
      "isOnline": true
    }
  ],
  "meta": { "total": 12, "page": 1, "limit": 20 },
  "message": "Alumni fetched"
}
```

---

### `GET /api/alumni/:id`

Get a single alumni's public profile.

**Auth:** `requireAuth`

**Business rules:** `id` is the `user.id` (not `user_profiles.id`). Returns `404` if the user exists but `is_alumni = false`.

---

### `GET /api/alumni/me`

An alumni views their own alumni profile. Returns `403` if `user_profiles.is_alumni = false` for the current user.

**Auth:** `requireAuth`

---

### Module Location

```text
src/app/alumni/
├── alumni.route.ts
├── alumni.controller.ts
├── alumni.service.ts
└── alumni.schema.ts
```

Presence reads (`Redis GET alumni:presence:{userId}`) are called inside `alumni.service.ts`. Registered at `/api/alumni` in `src/app.ts`.

---

## Web (Frontend)

### Pages

| Route | Component | Purpose |
| ----- | --------- | ------- |
| `/alumni` | `AlumniDirectoryPage` | Browseable directory with filters |
| `/alumni/$alumniId` | `AlumniProfilePage` | Individual alumni profile + "Start Chat" action |

`/api/alumni/me` is not exposed as a student-facing page — it is for alumni to verify their own public profile.

### TypeScript Types

```ts
type DegreeLevel = "diploma" | "bachelor" | "master" | "phd" | "other"

interface AlumniListItem {
  id: string
  name: string
  avatarUrl: string | null
  bio: string | null
  degreeLevel: DegreeLevel | null
  fieldOfStudy: string | null
  nationality: string | null
  acceptedScholarship: string | null
  isOnline: boolean
}

interface AlumniProfile extends AlumniListItem {
  isAlumni: boolean  // always true for a valid alumni; endpoint 404s if false
}

interface AlumniFilters {
  page?: number
  limit?: number
  fieldOfStudy?: string
  degreeLevel?: DegreeLevel
  onlineOnly?: boolean
}

interface PaginatedAlumni {
  data: AlumniListItem[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}
```

### `queries/alumni.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const alumniKeys = {
  all: ["alumni"] as const,
  list: (filters?: AlumniFilters) => [...alumniKeys.all, "list", filters] as const,
  detail: (id: string) => [...alumniKeys.all, "detail", id] as const,
}

export const alumniApi = {
  getAll: (filters?: AlumniFilters): Promise<PaginatedAlumni> =>
    axios.get(`${base}/api/alumni`, { params: filters, withCredentials: true }).then(r => r.data),
  getById: (id: string): Promise<AlumniProfile> =>
    axios.get(`${base}/api/alumni/${id}`, { withCredentials: true }).then(r => r.data),
}

export const alumniQueries = {
  list: (filters?: AlumniFilters) =>
    queryOptions({ queryKey: alumniKeys.list(filters), queryFn: () => alumniApi.getAll(filters) }),
  detail: (id: string) =>
    queryOptions({ queryKey: alumniKeys.detail(id), queryFn: () => alumniApi.getById(id) }),
}
```

### Directory Page (`/alumni`)

```ts
export const Route = createFileRoute("/_protected/alumni")({
  validateSearch: (search): AlumniFilters => {
    const parsed = filtersSchema.safeParse(search)
    return parsed.success ? parsed.data : {}
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(alumniQueries.list(deps)),
  component: AlumniDirectoryPage,
})
```

**Layout:**

```text
┌──────────────────────────────────────────────────────────────────────┐
│  Alumni Directory                                                    │
│  Connect with graduates who can guide your scholarship journey.      │
│                                                                      │
│  [Field of study: text input]  [Degree: select]  [Online only: ☐]  │
│                                                                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ [avatar] │ │ [avatar] │ │ [avatar] │ │ [avatar] │               │
│  │ Name     │ │ Name     │ │ Name     │ │ Name     │               │
│  │ Field    │ │ Field    │ │ Field    │ │ Field    │               │
│  │ ● Online │ │ ○ Offline│ │ ● Online │ │ ○ Offline│               │
│  │ [Award]  │ │ [Award]  │ │ [Award]  │ │ [Award]  │               │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘               │
│                                                                      │
│  [← Prev]  Page 1 of N  [Next →]                                    │
└──────────────────────────────────────────────────────────────────────┘
```

**Filters (URL-driven):**

| Filter | UI | Search param |
| ------ | -- | ------------ |
| Field of study | Debounced text input (300 ms) | `fieldOfStudy` |
| Degree level | Select: All / Diploma / Bachelor / Master / PhD / Other | `degreeLevel` |
| Online only | Checkbox | `onlineOnly=true` |

Changing any filter resets `page` to 1: `navigate({ search: (prev) => ({ ...prev, fieldOfStudy: value, page: undefined }) })`

`onlineOnly` is passed as string `"true"` / `undefined` and coerced by the schema. `meta.total` reflects the full pre-filter count — when `onlineOnly` is active, display "Showing N online alumni" rather than a page count.

**Alumni Card fields:**

| Field | Source |
| ----- | ------ |
| Avatar | `alumni.avatarUrl` — fall back to initials avatar |
| Name | `alumni.name` |
| Field of study | `alumni.fieldOfStudy` |
| Degree level | `alumni.degreeLevel` (formatted: `"bachelor"` → `"Bachelor's"`) |
| Online indicator | `alumni.isOnline` — green dot (online) or grey dot (offline) |
| Accepted scholarship | `alumni.acceptedScholarship` — truncated chip if set; omit if null |

Clicking anywhere on a card navigates to `/alumni/$alumniId`.

**Empty state:**
- No filters active: "No alumni are listed yet. Check back soon."
- Filters active: "No alumni match your filters." + link to clear filters.

### Profile Page (`/alumni/$alumniId`)

```ts
export const Route = createFileRoute("/_protected/alumni/$alumniId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(alumniQueries.detail(params.alumniId)),
  component: AlumniProfilePage,
})
```

**Layout:**

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ← Back to Alumni                                                    │
│                                                                      │
│  [avatar — 80px]   [Name]                     ● Online / ○ Offline  │
│                    [fieldOfStudy · degreeLevel]                      │
│                    [nationality]                                     │
│                                                                      │
│  [bio text — if set]                                                 │
│                                                                      │
│  🎓 Accepted: [acceptedScholarship title — if set]                  │
│                                                                      │
│                              [Start Chat →]                          │
└──────────────────────────────────────────────────────────────────────┘
```

All optional fields (fieldOfStudy, degreeLevel, nationality, bio, acceptedScholarship) are omitted from the UI when null.

### Start Chat Button

```tsx
const startChatMutation = useMutation({
  mutationFn: () => chatApi.getOrCreate(alumniId),
  onSuccess: (conversation) => {
    router.navigate({ to: "/chat/$conversationId", params: { conversationId: conversation.id } })
  },
  onError: (err) => {
    toast.error(err instanceof Error ? err.message : "Could not start chat")
  },
})
```

`chatApi.getOrCreate` is defined in `queries/chat.ts` — see [chat.md](./chat.md). The endpoint is idempotent: calling it twice returns the same conversation.

This button is visible to students only. Alumni viewing their own profile should not see it. Calling `POST /api/chat/conversations` as an alumni with yourself as the target will return a `400`.

### Animation Plan

#### Directory — card grid entrance (stagger)

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.045 } } }
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.28 } } }

<motion.div variants={container} initial="hidden" animate="show"
  className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
  {alumni.map((a) => (
    <motion.div key={a.id} variants={item}><AlumniCard alumni={a} /></motion.div>
  ))}
</motion.div>
```

#### Profile page — entrance

```tsx
<motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}>
  {/* profile content */}
</motion.div>
```

---

## Backend Contract Reference

| Endpoint | Method | Auth | Query / Body | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `GET /api/alumni` | GET | requireAuth + requireOnboarding | `page, limit, fieldOfStudy, degreeLevel, onlineOnly` | Paginated alumni list with live Redis presence |
| `GET /api/alumni/:id` | GET | requireAuth | — | Single alumni profile with live presence |
| `GET /api/alumni/me` | GET | requireAuth | — | Own alumni profile — 403 if caller is not alumni |

Query params for `GET /api/alumni`:

| Param | Type | Default |
| ----- | ---- | ------- |
| `page` | number | 1 |
| `limit` | number | 20 (max 50) |
| `fieldOfStudy` | string | — |
| `degreeLevel` | enum | — |
| `onlineOnly` | `"true"` | — |

---

## Known Backend Gaps

1. **`meta.total` ignores `onlineOnly`** — `total` reflects all alumni matching `fieldOfStudy`/`degreeLevel` before the Redis `onlineOnly` filter. When `onlineOnly=true`, `data` may be shorter than `limit` and `meta.totalPages` is meaningless. Show "Showing N online alumni" instead of page count.

2. **Presence is point-in-time** — `isOnline` is read from Redis at query time. No Socket.io event pushes presence changes to the directory; the green dot will not update live. Use `refetchInterval: 30_000` as a workaround.

3. **No `/api/alumni/me` pagination** — returns a single profile object. Returns `403` for non-alumni callers. Do not surface this route to students who have `isAlumni: false`.
