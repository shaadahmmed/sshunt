# Home (Student Dashboard)

Student landing page after login at `/home`. Composes a welcome banner, quick-action cards, recent applications, and personalised scholarship recommendations. All data is live — no mock values.

The current `src/routes/_protected/home.tsx` is a stub with hardcoded stats and broken links (`to="/auth/login"`). This doc describes the target state.

---

## TypeScript Types

```ts
// Returned by GET /api/recommendations — full scholarship row + matchScore
interface RecommendedScholarship {
  id: string
  title: string
  coverImageUrl: string | null
  country: string | null
  fieldOfStudy: string | null
  degreeLevel: string | null
  amount: number | null
  currency: string | null
  deadline: string | null
  matchScore: number  // 0–100
}

interface ScoreField {
  points: number
  max: number
  matched: boolean
}

interface ScoreBreakdown {
  degreeLevel: ScoreField
  fieldOfStudy: ScoreField
  nationality: ScoreField
  gpa: ScoreField
  gender: ScoreField
  age: ScoreField
}

interface ScholarshipScore {
  scholarshipId: string
  matchScore: number
  breakdown: ScoreBreakdown
}

interface RecommendationFilters {
  page?: number
  limit?: number
  minScore?: number
}

interface PaginatedRecommendations {
  data: RecommendedScholarship[]
  meta: { total: number; page: number; limit: number; totalPages: number }
}
```

---

## `queries/recommendation.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"
import type {
  RecommendationFilters,
  PaginatedRecommendations,
  ScholarshipScore,
} from "#/lib/types"

const base = env.VITE_APP_BASE_URL

export const recommendationKeys = {
  all: ["recommendations"] as const,
  list: (filters?: RecommendationFilters) =>
    [...recommendationKeys.all, "list", filters] as const,
  score: (scholarshipId: string) =>
    [...recommendationKeys.all, "score", scholarshipId] as const,
}

export const recommendationApi = {
  getAll: (filters?: RecommendationFilters): Promise<PaginatedRecommendations> =>
    axios
      .get(`${base}/api/recommendations`, { params: filters, withCredentials: true })
      .then((r) => r.data),
  getScore: (scholarshipId: string): Promise<ScholarshipScore> =>
    axios
      .get(`${base}/api/recommendations/${scholarshipId}/score`, { withCredentials: true })
      .then((r) => r.data),
}

export const recommendationQueries = {
  list: (filters?: RecommendationFilters) =>
    queryOptions({
      queryKey: recommendationKeys.list(filters),
      queryFn: () => recommendationApi.getAll(filters),
    }),
  score: (scholarshipId: string) =>
    queryOptions({
      queryKey: recommendationKeys.score(scholarshipId),
      queryFn: () => recommendationApi.getScore(scholarshipId),
    }),
}
```

---

## Route

```ts
// src/routes/_protected/home.tsx
import { createFileRoute } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { recommendationQueries } from "#/queries/recommendation"
import { applicationQueries } from "#/queries/application"

export const Route = createFileRoute("/_protected/home")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(recommendationQueries.list({ limit: 3 })),
      queryClient.ensureQueryData(applicationQueries.mine({ limit: 3 })),
    ]),
  component: HomePage,
})
```

Both queries are prefetched in the loader so the page renders without waterfalls. `applicationQueries.mine` already exists; only `recommendationQueries` is new.

---

## Layout

```text
┌──────────────────────────────────────────────────────────────────────┐
│  [Navbar — logo · user name · sign out button]                       │
│                                                                      │
│  Welcome back, [first name] 👋                                       │
│  Find scholarships that match your profile...                        │
│                                                                      │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │
│  │  🔍 Browse      │  │  📖 My Apps     │  │  👤 My Profile  │      │
│  │  Scholarships   │  │  Track status   │  │  Update profile │      │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘      │
│                                                                      │
│  Recent Applications                                    [View all →] │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  [title]   [In Review]   Step 2   Applied [date]              │  │
│  │  ...                                                           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Top Recommendations                                [Browse all →]   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │  [cover img] │  │  [cover img] │  │  [cover img] │               │
│  │  [title]     │  │  [title]     │  │  [title]     │               │
│  │  [country]   │  │  [country]   │  │  [country]   │               │
│  │  Match: 85%  │  │  Match: 72%  │  │  Match: 60%  │               │
│  └──────────────┘  └──────────────┘  └──────────────┘               │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Sections

### Welcome Banner

Reads from `authClient.useSession()` — no API call needed:

```tsx
const { data: session } = authClient.useSession()
const firstName = session?.user.name?.split(" ")[0] ?? "there"
```

### Quick Action Cards

Three cards linking to the correct routes (not `/auth/login` as in the stub):

| Card | Icon | Link |
| ---- | ---- | ---- |
| Browse Scholarships | `Search` | `/scholarships` |
| My Applications | `BookOpen` | `/applications` |
| My Profile | `User` | `/profile` |

### Recent Applications

Shows the 3 most recent applications from `applicationQueries.mine({ limit: 3 })`. Each row shows scholarship title, status badge, current step indicator, and applied date. The "View all →" link goes to `/applications`.

When `data.length === 0`: "You haven't applied to any scholarships yet." with a CTA to `/scholarships`.

```tsx
const { data: appsData } = useSuspenseQuery(applicationQueries.mine({ limit: 3 }))
```

### Top Recommendations

Shows the top 3 scholarship recommendations from `recommendationQueries.list({ limit: 3 })`. Renders as a 3-column card grid. The "Browse all →" link goes to `/scholarships?tab=recommended` (or `/scholarships` with filter state).

```tsx
const { data: recsData } = useSuspenseQuery(recommendationQueries.list({ limit: 3 }))
```

When `data.length === 0` (e.g., no published scholarships match the profile): show a prompt to complete the profile with a link to `/profile`.

---

## Recommendation Card

Each card in the Top Recommendations section:

```tsx
<Link to="/scholarships/$scholarshipId" params={{ scholarshipId: rec.id }}>
  <div className="group rounded-2xl border bg-card p-4 transition hover:border-emerald-400/30">
    {rec.coverImageUrl && (
      <img
        src={rec.coverImageUrl}
        alt={rec.title}
        className="mb-3 h-28 w-full rounded-lg object-cover"
      />
    )}
    <p className="font-semibold text-sm line-clamp-2">{rec.title}</p>
    <p className="mt-0.5 text-muted-foreground text-xs">{rec.country ?? "International"}</p>
    {rec.amount && (
      <p className="mt-0.5 text-xs">
        {rec.currency ?? "USD"} {rec.amount.toLocaleString()}
      </p>
    )}
    <MatchScoreBadge score={rec.matchScore} />
  </div>
</Link>
```

### Match Score Badge

A small pill showing the score with colour-coded background:

```tsx
function MatchScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
    score >= 50 ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                  "bg-orange-500/10 text-orange-500 border-orange-500/20"

  return (
    <span className={cn("mt-2 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", color)}>
      {score}% match
    </span>
  )
}
```

---

## Score Breakdown (Detail Use)

`recommendationApi.getScore` is used on the scholarship detail page (see `docs/scholarships.md`) to show a per-field breakdown to the student. It is not needed on the home page itself, but is wired in `recommendationQueries.score` for reuse.

The breakdown fields and their max points:

| Field | Max | When matched |
| ----- | --- | ------------ |
| `degreeLevel` | 30 | Scholarship `degreeLevel` is null or equals profile value |
| `gpa` | 25 | Profile GPA is within scholarship `minGpa`–`maxGpa` range |
| `fieldOfStudy` | 20 | Scholarship `fieldOfStudy` is null or equals profile value |
| `nationality` | 15 | Scholarship `nationality` is null or equals profile value |
| `gender` | 5 | Scholarship `gender` is null/`"any"` or equals profile value |
| `age` | 5 | Age is within scholarship `minAge`–`maxAge` range |

Total max: **100 points**.

---

## Animation Plan

### Welcome entrance

```tsx
<motion.div
  initial={{ opacity: 0, y: 16 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
>
  {/* welcome text */}
</motion.div>
```

### Quick action cards — stagger

```tsx
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
}

<motion.div variants={container} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-3">
  {quickActions.map((action) => (
    <motion.div key={action.label} variants={item}>
      <QuickActionCard {...action} />
    </motion.div>
  ))}
</motion.div>
```

### Recommendation cards — stagger (delayed after actions)

Same `container/item` pattern with `delayChildren: 0.15` on the container transition.

---

## Backend Contract Reference

All endpoints require `requireAuth + requireOnboarding`.

| Endpoint | Method | Auth | Query | Description |
| -------- | ------ | ---- | ----- | ----------- |
| `/api/recommendations` | `GET` | requireAuth + requireOnboarding | `page, limit, minScore` | Returns paginated scholarships scored and sorted by match against the user's profile |
| `/api/recommendations/:id/score` | `GET` | requireAuth + requireOnboarding | — | Returns match score + per-field breakdown for one scholarship |

Query params for `GET /api/recommendations`:

| Param | Type | Default | Description |
| ----- | ---- | ------- | ----------- |
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Max 100 |
| `minScore` | number | 0 | Minimum match score (0–100) |

Scoring algorithm (server-side, `recommendations.service.ts`):

- All published, non-deleted scholarships are loaded and scored in memory.
- Scoring is done per-field (see breakdown table above); total is summed.
- Results are filtered by `minScore`, then sorted descending by `matchScore`, then paginated.
- `total` in `meta` reflects post-filter count, not total published scholarships.

---

## Known Backend Gaps

1. **No stats endpoint** — The stub shows hardcoded "10,000+ scholarships / 80+ countries / $12,000 avg award / 48 hrs review". No backend endpoint provides these figures. Either remove the stats bar or keep it as static marketing copy and don't try to wire it to the API.

2. **Scoring is in-memory** — Recommendations are computed at request time by loading all published scholarships. This is fine for small datasets but will degrade as the catalogue grows. No caching layer exists yet.

3. **No `onboarding` guard on home** — `requireOnboarding` on the recommendations endpoint means calling it before onboarding completes returns a 403. The loader should skip or gracefully handle the 403 when the user has not yet onboarded (redirect them to `/onboarding` instead).
