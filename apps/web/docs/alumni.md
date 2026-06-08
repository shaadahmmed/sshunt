# Alumni

Student-facing alumni directory and profile pages. Students browse and filter alumni, view individual profiles, and initiate a chat session from the profile page.

Pages:
- `/alumni` — browseable directory with filters
- `/alumni/$alumniId` — individual alumni profile + "Start Chat" action

The `/api/alumni/me` endpoint is for alumni users to verify their own public profile — it is not exposed as a student-facing page.

---

## TypeScript Types

Derived from `listAlumni` and `buildAlumniProfile` service responses:

```ts
type DegreeLevel = "diploma" | "bachelor" | "master" | "phd" | "other"

// List item — returned by GET /api/alumni
interface AlumniListItem {
  id: string
  name: string
  avatarUrl: string | null
  bio: string | null
  degreeLevel: DegreeLevel | null
  fieldOfStudy: string | null
  nationality: string | null
  acceptedScholarship: string | null  // title of the most recent accepted scholarship
  isOnline: boolean                   // live Redis presence flag
}

// Full profile — returned by GET /api/alumni/:id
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

---

## `queries/alumni.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type { AlumniFilters, AlumniListItem, AlumniProfile, PaginatedAlumni } from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const alumniKeys = {
  all: ["alumni"] as const,
  list: (filters?: AlumniFilters) =>
    [...alumniKeys.all, "list", filters] as const,
  detail: (id: string) =>
    [...alumniKeys.all, "detail", id] as const,
}

export const alumniApi = {
  getAll: (filters?: AlumniFilters): Promise<PaginatedAlumni> =>
    axios
      .get(`${base}/api/alumni`, { params: filters, withCredentials: true })
      .then((r) => r.data),
  getById: (id: string): Promise<AlumniProfile> =>
    axios
      .get(`${base}/api/alumni/${id}`, { withCredentials: true })
      .then((r) => r.data),
}

export const alumniQueries = {
  list: (filters?: AlumniFilters) =>
    queryOptions({
      queryKey: alumniKeys.list(filters),
      queryFn: () => alumniApi.getAll(filters),
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: alumniKeys.detail(id),
      queryFn: () => alumniApi.getById(id),
    }),
}
```

---

## Directory Page — `/alumni`

### Route

```ts
// src/routes/_protected/alumni.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { z } from "zod"
import { alumniQueries } from "#/queries/alumni"

const filtersSchema = z.object({
  fieldOfStudy: z.string().optional(),
  degreeLevel: z
    .enum(["diploma", "bachelor", "master", "phd", "other"])
    .optional(),
  onlineOnly: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  page: z.coerce.number().int().min(1).optional(),
})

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

### Layout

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

### Filters

URL-driven. Changing a filter updates search params and re-runs the loader.

| Filter | UI | Search param |
| ------ | -- | ------------ |
| Field of study | Debounced text input (300 ms) | `fieldOfStudy` (string) |
| Degree level | Select: All / Diploma / Bachelor / Master / PhD / Other | `degreeLevel` |
| Online only | Checkbox | `onlineOnly=true` |

Changing any filter resets `page` to 1:

```tsx
navigate({ search: (prev) => ({ ...prev, fieldOfStudy: value, page: undefined }) })
```

`onlineOnly` is passed as a string query param (`"true"` / `undefined`) and coerced by the schema. The backend filters out offline users post-fetch from Redis, so the `meta.total` reflects the full pre-filter count — see Known Backend Gaps.

### Alumni Card

Clicking anywhere on a card navigates to `/alumni/$alumniId`.

| Field | Source |
| ----- | ------ |
| Avatar | `alumni.avatarUrl` — fall back to initials avatar |
| Name | `alumni.name` |
| Field of study | `alumni.fieldOfStudy` |
| Degree level | `alumni.degreeLevel` (formatted: `"bachelor"` → `"Bachelor's"`) |
| Online indicator | `alumni.isOnline` — green dot (online) or grey dot (offline) |
| Accepted scholarship | `alumni.acceptedScholarship` — truncated chip if set; omit if null |

### Empty State

When `data.length === 0`:

- **No filters active:** "No alumni are listed yet. Check back soon."
- **Filters active:** "No alumni match your filters." with a link to clear filters.

---

## Profile Page — `/alumni/$alumniId`

### Route

```ts
// src/routes/_protected/alumni.$alumniId.tsx
import { createFileRoute } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { alumniQueries, alumniApi, alumniKeys } from "#/queries/alumni"
import { chatApi } from "#/queries/chat"

export const Route = createFileRoute("/_protected/alumni/$alumniId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(alumniQueries.detail(params.alumniId)),
  component: AlumniProfilePage,
})
```

### Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  ← Back to Alumni                                                    │
│                                                                      │
│  [avatar — 80px]   [Name]                      ● Online / ○ Offline │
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

### Profile Fields

| Field | Source | Condition |
| ----- | ------ | --------- |
| Avatar | `alumni.avatarUrl` — fall back to initials | Always |
| Name | `alumni.name` | Always |
| Online status | `alumni.isOnline` | Always |
| Field of study | `alumni.fieldOfStudy` | Only when set |
| Degree level | `alumni.degreeLevel` | Only when set |
| Nationality | `alumni.nationality` | Only when set |
| Bio | `alumni.bio` | Only when set |
| Accepted scholarship | `alumni.acceptedScholarship` | Only when set |

### Start Chat Button

Clicking "Start Chat" calls `POST /api/chat/conversations` with `{ alumniId }`, then navigates to the conversation. Since students are the only users who can initiate conversations, this button is visible to students only.

```tsx
const queryClient = useQueryClient()
const router = useRouter()
const { alumniId } = Route.useParams()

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

`chatApi.getOrCreate` is defined in `queries/chat.ts` — see `docs/chat.md`. The endpoint is idempotent: calling it twice returns the same conversation.

---

## Animation Plan

### Directory — card grid entrance (stagger)

```tsx
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
}
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
}

<motion.div variants={container} initial="hidden" animate="show"
  className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
>
  {alumni.map((a) => (
    <motion.div key={a.id} variants={item}>
      <AlumniCard alumni={a} />
    </motion.div>
  ))}
</motion.div>
```

### Profile page — entrance

```tsx
<motion.div
  initial={{ opacity: 0, y: 18 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
>
  {/* profile content */}
</motion.div>
```

---

## Backend Contract Reference

All endpoints require `requireAuth`. The list endpoint additionally requires `requireOnboarding`.

| Endpoint | Method | Auth | Query / Body | Description |
| -------- | ------ | ---- | ------------ | ----------- |
| `/api/alumni` | `GET` | requireAuth + requireOnboarding | `page, limit, fieldOfStudy, degreeLevel, onlineOnly` | Paginated alumni list with live presence |
| `/api/alumni/:id` | `GET` | requireAuth | — | Single alumni profile with live presence |
| `/api/alumni/me` | `GET` | requireAuth | — | Own alumni profile — 403 if the caller is not an alumni |

Query params for `GET /api/alumni`:

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Max 50 |
| `fieldOfStudy` | string | — | Case-insensitive `ILIKE` filter |
| `degreeLevel` | enum | — | One of `diploma / bachelor / master / phd / other` |
| `onlineOnly` | `"true"` | — | Post-fetch Redis filter — see gap below |

---

## Known Backend Gaps

1. **`meta.total` ignores `onlineOnly`** — The `total` count in the paginated response reflects all alumni matching `fieldOfStudy`/`degreeLevel` filters, before the `onlineOnly` client-side filter is applied. When `onlineOnly=true`, the returned `data` may be shorter than `limit` even on the first page, and `meta.totalPages` is meaningless. Display "Showing N online alumni" as a note rather than a page count when `onlineOnly` is active.

2. **Presence is point-in-time** — `isOnline` is read from Redis at query time. There is no Socket.io event that pushes presence changes to the directory page; a student watching the directory will not see the green dot update live. Stale-while-revalidate via `refetchInterval: 30_000` is an acceptable workaround.

3. **No pagination on `/api/alumni/me`** — `GET /api/alumni/me` returns a single profile object with no pagination concerns. It 403s for non-alumni callers — do not surface this route to students who have `isAlumni: false`.
