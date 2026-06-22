# Blogs

## Overview

Agencies can publish blog posts — guides, success stories, scholarship tips, or announcements. Blogs belong to an agency and are authored by an agency member (owner or moderator). Published blogs are publicly visible to all authenticated students.

| Role              | Create | Edit | Publish / Unpublish | Delete |
| ----------------- | ------ | ---- | ------------------- | ------ |
| Agency owner      | ✅     | ✅   | ✅                  | ✅     |
| Agency moderator  | ✅     | ✅   | ✅                  | ❌     |
| Student / Alumni  | —      | —    | —                   | —      |

Agency blog management lives under `/agency/blogs/*`. Student-facing blog browsing lives under `/blogs`.

Content is stored as **Markdown**. The frontend renders it with a Markdown renderer on the read page.

---

## End-to-End Flows

### Agency Creates and Publishes a Blog

```text
1. Agency member navigates to /agency/blogs/create
2. Fills title, content (Markdown), optional cover image, optional tags
3. POST /api/agency/blogs → status = draft, slug auto-generated
4. Member can continue editing or immediately publish:
   POST /api/agency/blogs/:id/publish → status = published, publishedAt = now()
5. Published blog appears on /blogs for all students
```

### Agency Unpublishes or Deletes

```text
Unpublish:  POST /api/agency/blogs/:id/unpublish → status = draft, publishedAt = null
Delete:     DELETE /api/agency/blogs/:id → soft-deleted (deletedAt set)
            Owner only. Both draft and published blogs can be deleted.
            Deleted blogs are no longer returned to students.
```

### Cover Image Upload

```text
Handled inline during create/edit — same multipart form submit.
If a new cover image is provided on update, the old Cloudinary asset is deleted first.
```

---

## API (Backend)

### Agency Blog Management

All agency blog routes require `requireAuth` + `requireApprovedAgency`. Permission checks per action are listed below.

---

#### `POST /api/agency/blogs`

Create a new blog post as a draft.

**Auth:** `requirePermission({ blog: ['create'] })`

**Content-Type:** `multipart/form-data`

| Field        | Type     | Required | Notes                                             |
| ------------ | -------- | -------- | ------------------------------------------------- |
| `title`      | string   | yes      | 5–200 chars                                       |
| `content`    | string   | yes      | Markdown, max 50 000 chars                        |
| `coverImage` | file     | no       | JPEG / PNG / WebP · max 5 MB · stored in `scholarship-hunt/blogs/` |
| `tags`       | string[] | no       | JSON array of strings, max 10 tags, each ≤ 30 chars |

**Business rules:**
- `slug` auto-generated: lowercased, spaces → hyphens, non-alphanumeric stripped, `-{createId().slice(0, 6)}` suffix for uniqueness (`createId` from `@paralleldrive/cuid2`, already installed).
- `agencyId` set from `req.agency.id`.
- `authorId` set from `req.user.id`.
- `status` always `draft` on creation.

**Response `201`:** full blog object.

---

#### `GET /api/agency/blogs`

List all blogs for the current agency (all statuses: draft + published).

**Auth:** `requirePermission({ blog: ['read'] })`

**Query params:**

| Param    | Type   | Notes                                       |
| -------- | ------ | ------------------------------------------- |
| `status` | string | `draft`, `published`                        |
| `page`   | int    | default `1`                                 |
| `limit`  | int    | default `20`, max `50`                      |
| `search` | string | case-insensitive match on title             |

**Response `200`:** `{ data: AgencyBlog[], meta: { total, page, limit, totalPages } }`

---

#### `GET /api/agency/blogs/:id`

Get a single blog owned by the current agency.

**Auth:** `requirePermission({ blog: ['read'] })`

**Errors:** `404` if blog not found or does not belong to this agency.

**Response `200`:** full blog object including `content`.

---

#### `PUT /api/agency/blogs/:id`

Update a blog post.

**Auth:** `requirePermission({ blog: ['update'] })`

**Content-Type:** `multipart/form-data`

| Field        | Notes                                                          |
| ------------ | -------------------------------------------------------------- |
| `title`      | Updated title                                                  |
| `content`    | Updated Markdown content                                       |
| `coverImage` | Replaces existing cover — old Cloudinary asset deleted first   |
| `tags`       | JSON array — replaces existing tags entirely                   |

**Business rules:** Updating a `published` blog does not change its `publishedAt` timestamp or set it back to draft. Slug is not re-generated on title change (slug is immutable after creation).

---

#### `POST /api/agency/blogs/:id/publish`

Transition `draft` → `published`.

**Auth:** `requirePermission({ blog: ['publish'] })`

**Business rules:**
- Sets `status = published`, `publishedAt = now()`.
- Returns `409` if already published.

**Response `200`:** `{ message: "Blog published", data: { id, status, publishedAt } }`

---

#### `POST /api/agency/blogs/:id/unpublish`

Transition `published` → `draft`.

**Auth:** `requirePermission({ blog: ['publish'] })`

**Business rules:**
- Sets `status = draft`, `publishedAt = null`.
- Returns `409` if already a draft.

**Response `200`:** `{ message: "Blog unpublished", data: { id, status } }`

---

#### `DELETE /api/agency/blogs/:id`

Soft-delete a blog post (owner only).

**Auth:** `requirePermission({ blog: ['delete'] })` — only the agency owner role passes this check.

**Business rules:**
- Sets `deletedAt = now()`.
- Both draft and published blogs can be deleted.
- Deleted blogs are excluded from all read endpoints.

**Response `204`:** no body.

---

### Public Blog Routes (Student-Facing)

Require `requireAuth` only — no agency membership needed. Only `published` and non-deleted blogs are returned.

---

#### `GET /api/blogs`

Browse all published blogs across all agencies, paginated.

**Query params:**

| Param      | Type   | Notes                                                   |
| ---------- | ------ | ------------------------------------------------------- |
| `agencyId` | string | Filter by a specific agency                             |
| `tag`      | string | Filter by a single tag (exact match, case-insensitive)  |
| `search`   | string | Full-text search on title                               |
| `page`     | int    | default `1`                                             |
| `limit`    | int    | default `20`, max `50`                                  |
| `sortBy`   | string | `publishedAt` (default), `title`                        |
| `sortOrder`| string | `desc` (default), `asc`                                 |

**Response `200`:** `{ data: PublicBlog[], meta: { total, page, limit, totalPages } }`

`PublicBlog` includes `id`, `title`, `slug`, `coverImage`, `tags`, `publishedAt`, `author: { id, name }`, `agency: { id, name, logo }`.

---

#### `GET /api/blogs/:slug`

Read a single published blog by slug.

**Business rules:** Returns `404` if not found, not published, or soft-deleted.

**Response `200`:** full blog object including `content` (Markdown).

---

### RBAC Permissions

Permissions consumed by the blog module. Add the `blog` resource to `src/lib/rbac.ts` — both to `statements` and to each relevant role in the `roles` object:

| Permission        | Owner | Moderator |
| ----------------- | ----- | --------- |
| `blog.create`     | ✅    | ✅        |
| `blog.read`       | ✅    | ✅        |
| `blog.update`     | ✅    | ✅        |
| `blog.publish`    | ✅    | ✅        |
| `blog.delete`     | ✅    | ❌        |

---

### Module Location

```text
src/app/agency-blogs/
├── agency-blogs.route.ts
├── agency-blogs.controller.ts
├── agency-blogs.service.ts
└── agency-blogs.schema.ts

src/app/blogs/
├── blogs.route.ts
├── blogs.controller.ts
└── blogs.service.ts
```

`/api/agency/blogs` → registered from `agency-blogs` module.
`/api/blogs` → registered from `blogs` module.

---

### Database Schema

```ts
// src/db/schema/blog.ts
export const blogs = pgTable("blogs", {
  id:                 varchar("id").primaryKey().$defaultFn(() => createId()),
  agencyId:           varchar("agency_id").notNull().references(() => agencies.id),
  authorId:           varchar("author_id").notNull().references(() => user.id),
  title:              varchar("title", { length: 200 }).notNull(),
  slug:               varchar("slug").notNull().unique(),
  content:            text("content").notNull(),
  coverImage:         varchar("cover_image"),            // Cloudinary URL
  coverImagePublicId: varchar("cover_image_public_id"),  // for Cloudinary delete
  tags:               jsonb("tags").$type<string[]>().default([]),
  status:             varchar("status", { enum: ["draft", "published"] }).notNull().default("draft"),
  publishedAt:        timestamp("published_at"),
  createdAt:          timestamp("created_at").notNull().defaultNow(),
  updatedAt:          timestamp("updated_at").notNull().defaultNow(),
  deletedAt:          timestamp("deleted_at"),
})
```

**Indexes:**
- `(agencyId, status, deletedAt)` — agency list queries
- `(status, deletedAt, publishedAt)` — public browse
- `slug` — unique, used in public read route

---

## Web (Frontend)

### Route Map

#### Agency (management)

| URL | Component | Purpose |
| --- | --------- | ------- |
| `/agency/blogs` | `AgencyBlogsPage` | List agency's blogs with status filter |
| `/agency/blogs/create` | `CreateBlogPage` | Create new blog post |
| `/agency/blogs/$id/edit` | `EditBlogPage` | Edit existing blog |

#### Student (read)

| URL | Component | Purpose |
| --- | --------- | ------- |
| `/blogs` | `BlogsPage` | Browse all published blogs |
| `/blogs/$slug` | `BlogDetailPage` | Read a single blog post |

---

### Agency Sidebar

Add a "Blog" nav item between "My Scholarships" and "Applications":

```ts
{ label: "Blog", to: "/agency/blogs", icon: BookText, isActive: (p) => p.startsWith("/agency/blogs") }
```

---

### TypeScript Types

```ts
type BlogStatus = "draft" | "published"

// Agency management view
interface AgencyBlog {
  id: string
  title: string
  slug: string
  coverImage: string | null
  tags: string[]
  status: BlogStatus
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  author: { id: string; name: string }
}

// Agency management view — includes content
interface AgencyBlogDetail extends AgencyBlog {
  content: string
}

// Public view (student)
interface PublicBlog {
  id: string
  title: string
  slug: string
  coverImage: string | null
  tags: string[]
  publishedAt: string
  author: { id: string; name: string }
  agency: { id: string; name: string; logo: string | null }
}

// Public view — includes content
interface PublicBlogDetail extends PublicBlog {
  content: string
}

interface BlogFilters {
  page?: number
  limit?: number
  status?: BlogStatus   // agency-side only
  search?: string
  agencyId?: string     // public-side only
  tag?: string          // public-side only
  sortBy?: "publishedAt" | "title"
  sortOrder?: "asc" | "desc"
}

interface CreateBlogInput {
  title: string
  content: string
  coverImage?: File
  tags?: string[]
}

type UpdateBlogInput = Partial<CreateBlogInput>
```

---

### `queries/blog.ts`

```ts
import axios from "axios"
import { queryOptions } from "@tanstack/react-query"
import { env } from "#/env"

const base = env.VITE_APP_BASE_URL

export const blogKeys = {
  all: ["blogs"] as const,
  // Public
  list: (filters?: BlogFilters) => [...blogKeys.all, "list", filters] as const,
  detail: (slug: string) => [...blogKeys.all, "detail", slug] as const,
  // Agency
  agency: {
    all: ["blogs", "agency"] as const,
    list: (filters?: BlogFilters) => [...blogKeys.agency.all, "list", filters] as const,
    detail: (id: string) => [...blogKeys.agency.all, "detail", id] as const,
  },
}

export const blogApi = {
  // Public (student)
  list: (filters?: BlogFilters) =>
    axios.get(`${base}/api/blogs`, { params: filters, withCredentials: true })
      .then(r => r.data as { data: PublicBlog[]; meta: PaginationMeta }),
  getBySlug: (slug: string) =>
    axios.get(`${base}/api/blogs/${slug}`, { withCredentials: true })
      .then(r => r.data as { data: PublicBlogDetail; message: string }),

  // Agency management
  agencyList: (filters?: BlogFilters) =>
    axios.get(`${base}/api/agency/blogs`, { params: filters, withCredentials: true })
      .then(r => r.data as { data: AgencyBlog[]; meta: PaginationMeta }),
  agencyGet: (id: string) =>
    axios.get(`${base}/api/agency/blogs/${id}`, { withCredentials: true })
      .then(r => r.data as { data: AgencyBlogDetail; message: string }),
  agencyCreate: (data: FormData) =>
    axios.post(`${base}/api/agency/blogs`, data, { withCredentials: true })
      .then(r => r.data as { data: AgencyBlogDetail; message: string }),
  agencyUpdate: (id: string, data: FormData) =>
    axios.put(`${base}/api/agency/blogs/${id}`, data, { withCredentials: true })
      .then(r => r.data as { data: AgencyBlog; message: string }),
  agencyPublish: (id: string) =>
    axios.post(`${base}/api/agency/blogs/${id}/publish`, {}, { withCredentials: true }).then(r => r.data),
  agencyUnpublish: (id: string) =>
    axios.post(`${base}/api/agency/blogs/${id}/unpublish`, {}, { withCredentials: true }).then(r => r.data),
  agencyDelete: (id: string) =>
    axios.delete(`${base}/api/agency/blogs/${id}`, { withCredentials: true }).then(r => r.data),
}

export const blogQueries = {
  // Public
  list: (filters?: BlogFilters) =>
    queryOptions({ queryKey: blogKeys.list(filters), queryFn: () => blogApi.list(filters) }),
  detail: (slug: string) =>
    queryOptions({ queryKey: blogKeys.detail(slug), queryFn: () => blogApi.getBySlug(slug) }),
  // Agency
  agencyList: (filters?: BlogFilters) =>
    queryOptions({ queryKey: blogKeys.agency.list(filters), queryFn: () => blogApi.agencyList(filters) }),
  agencyDetail: (id: string) =>
    queryOptions({ queryKey: blogKeys.agency.detail(id), queryFn: () => blogApi.agencyGet(id) }),
}
```

---

### Agency Blog List (`/agency/blogs`)

```ts
export const Route = createFileRoute("/agency/blogs")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(blogQueries.agencyList()),
  component: AgencyBlogsPage,
})
```

Filter tabs: **All · Draft · Published**. Search input (debounced 300ms).

Per-row layout:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  [Cover thumb or placeholder]  Title                  [Status badge]  │
│                                By {author}  ·  {date}                 │
│                                Tags: scholarship, tips                 │
│                               [Edit]  [Publish/Unpublish]  [Delete]   │
└──────────────────────────────────────────────────────────────────────┘
```

Action buttons by status:

| Status      | Actions (owner)                | Actions (moderator)        |
| ----------- | ------------------------------ | -------------------------- |
| `draft`     | Edit · Publish · Delete        | Edit · Publish             |
| `published` | Edit · Unpublish · Delete      | Edit · Unpublish           |

Delete requires an `AlertDialog` confirmation.

**Moderator check:** hide Delete button when the current user is not the org owner. The `agencies` table has no `ownerId` field — derive ownership from the org membership role. The agency detail query should include `memberRole: "owner" | "moderator"` for the current user; use `memberRole === "owner"` to show or hide Delete.

---

### Create Blog (`/agency/blogs/create`)

```ts
export const Route = createFileRoute("/agency/blogs/create")({
  component: CreateBlogPage,
})
```

Three-section layout:

**Section 1 — Header**
- Cover image upload (drag-and-drop zone or click-to-select; JPEG/PNG/WebP, max 5 MB; preview shown after pick)
- Title input

**Section 2 — Content**
- Markdown textarea with a minimal toolbar (bold, italic, heading, link, code block, list)
- Live preview toggle (split-pane: editor left, rendered right)

**Section 3 — Metadata**
- Tags input (comma-separated or press Enter to add; rendered as removable chips)

Footer: "Save as Draft" button + "Publish immediately" toggle checkbox.

```ts
async function handleSubmit(publishNow: boolean) {
  const fd = new FormData()
  fd.append("title", form.title)
  fd.append("content", form.content)
  if (form.coverImage) fd.append("coverImage", form.coverImage)
  if (form.tags.length) fd.append("tags", JSON.stringify(form.tags))

  const created = await blogApi.agencyCreate(fd)
  if (publishNow) await blogApi.agencyPublish(created.data.id)

  queryClient.invalidateQueries({ queryKey: blogKeys.agency.all })
  toast.success(publishNow ? "Blog published." : "Draft saved.")
  router.navigate({ to: "/agency/blogs" })
}
```

**Two-step failure note:** if create succeeds but publish fails → "Blog saved as draft — you can publish it from Blog Management."

---

### Edit Blog (`/agency/blogs/$id/edit`)

```ts
export const Route = createFileRoute("/agency/blogs/$id/edit")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(blogQueries.agencyDetail(params.id)),
  component: EditBlogPage,
})
```

Same form layout as Create, pre-populated from loader data. Update mutation:

```ts
const updateMutation = useMutation({
  mutationFn: (fd: FormData) => blogApi.agencyUpdate(blog.id, fd),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: blogKeys.agency.detail(blog.id) })
    queryClient.invalidateQueries({ queryKey: blogKeys.agency.all })
    // Also invalidate public cache if published
    if (blog.status === "published") {
      queryClient.invalidateQueries({ queryKey: blogKeys.detail(blog.slug) })
    }
    toast.success("Blog updated.")
  },
})
```

---

### Blog Browse (`/blogs`)

```ts
export const Route = createFileRoute("/_protected/blogs")({
  validateSearch: (search): BlogFilters => ({ /* parse page, limit, search, tag */ }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(blogQueries.list(deps)),
  component: BlogsPage,
})
```

Filter controls: Search (debounced 300ms), Tag filter (Select or chip list of popular tags).

**Blog Card:**

```text
┌──────────────────────────────────────────────────────┐
│  [Cover image strip — 160px tall; gradient fallback]  │
│  Title (2-line clamp)                                 │
│  {Agency name}  ·  {Author name}  ·  {relative date} │
│  [tag1]  [tag2]  [tag3]                               │
│  [ Read More → ]                                      │
└──────────────────────────────────────────────────────┘
```

**Empty state:** "No blog posts yet. Check back soon." (no filter) / "No posts match your search." (with filter).

**Loading state:** 6 skeleton cards matching the card height.

---

### Blog Detail (`/blogs/$slug`)

```ts
export const Route = createFileRoute("/_protected/blogs/$slug")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(blogQueries.detail(params.slug)),
  component: BlogDetailPage,
  errorComponent: () => <NotFound message="Blog post not found" />,
})
```

Layout:

```text
┌──────────────────────────────────────────────────────────────┐
│  [Cover image — full width, 300px tall, object-cover]        │
│                                                              │
│  Tags: [chip] [chip]                                         │
│  Title (font-bold text-3xl)                                  │
│  By {Author}  ·  {Agency}  ·  Published {date}              │
│                                                              │
│  ───────────────────────────────────────────────────────     │
│                                                              │
│  [Rendered Markdown content]                                 │
│   max-w-3xl, prose, prose-invert (for dark mode)            │
│                                                              │
│  ───────────────────────────────────────────────────────     │
│  ← Back to Blogs                                             │
└──────────────────────────────────────────────────────────────┘
```

Render Markdown with `react-markdown` + `remark-gfm` (GitHub Flavored Markdown). **These are not yet installed — run `pnpm --filter=web add react-markdown remark-gfm` before building this page.** `@tailwindcss/typography` is already installed. Apply `prose prose-invert prose-emerald` Tailwind Typography classes for readable typeset.

---

### Animation Plan

#### Blog list — card entrance stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } }

<motion.div variants={container} initial="hidden" animate="show"
  className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
  {blogs.map(blog => (
    <motion.div key={blog.id} variants={item} layout>
      <BlogCard blog={blog} />
    </motion.div>
  ))}
</motion.div>
```

#### Card — hover lift

```tsx
<motion.div whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(0,0,0,0.18)" }}
  transition={{ duration: 0.2 }}
  className="rounded-2xl border border-border bg-card overflow-hidden cursor-pointer">
```

#### Detail — entrance

```tsx
// Cover image
<motion.div initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }}
  transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }} />

// Content block
<motion.article initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.2, duration: 0.4 }} />
```

#### Agency list — row stagger

```tsx
const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.25 } } }
```

#### Status badge — cross-fade

```tsx
<AnimatePresence mode="wait">
  <motion.span key={blog.status} initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
    transition={{ duration: 0.15 }} className={cn(/* badge classes */)} />
</AnimatePresence>
```

---

## Backend Contract Reference

### Agency Blog Endpoints

| Endpoint | Method | Auth | Description |
| -------- | ------ | ---- | ----------- |
| `POST /api/agency/blogs` | POST | requireAuth + `blog.create` + requireApprovedAgency | Create draft blog |
| `GET /api/agency/blogs` | GET | requireAuth + `blog.read` + requireApprovedAgency | List agency blogs (all statuses) |
| `GET /api/agency/blogs/:id` | GET | requireAuth + `blog.read` + requireApprovedAgency | Get single blog with content |
| `PUT /api/agency/blogs/:id` | PUT | requireAuth + `blog.update` + requireApprovedAgency | Update blog (title, content, cover, tags) |
| `POST /api/agency/blogs/:id/publish` | POST | requireAuth + `blog.publish` + requireApprovedAgency | `draft` → `published` |
| `POST /api/agency/blogs/:id/unpublish` | POST | requireAuth + `blog.publish` + requireApprovedAgency | `published` → `draft` |
| `DELETE /api/agency/blogs/:id` | DELETE | requireAuth + `blog.delete` + requireApprovedAgency | Soft-delete (owner only) |

### Public Blog Endpoints

| Endpoint | Method | Auth | Description |
| -------- | ------ | ---- | ----------- |
| `GET /api/blogs` | GET | requireAuth | Browse published blogs, paginated |
| `GET /api/blogs/:slug` | GET | requireAuth | Read published blog by slug |

### Status Machine

```text
draft ──publish──► published
  │                    │
  └────────────────────┘  (unpublish returns to draft)
  │
  └──delete (soft)──► deleted (excluded from all queries)
```

**Schema notes:**
- `blogs.status` enum: `draft | published`
- `blogs.slug` is immutable after creation
- `blogs.publishedAt` is `null` for drafts; set to `now()` on first publish, cleared on unpublish
- `blogs.deletedAt` soft-delete — all queries apply `WHERE deleted_at IS NULL`
- Cover image deletion from Cloudinary happens synchronously before the new upload on `PUT`
