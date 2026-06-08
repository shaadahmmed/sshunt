# Scholarships

## Overview

Two types of scholarships live in the same `scholarships` table, differentiated by `type`:

| Type       | Source                       | How students apply            |
| ---------- | ---------------------------- | ----------------------------- |
| `internal` | Posted by an approved agency | In-app multi-step application |
| `external` | Scraped from external sites  | Redirect to `source_url`      |

**Internal scholarships** go through a status lifecycle: `draft` → `published` → `closed`. Only `published` scholarships are visible to students.

**External scholarships** are always visible once created. They have no in-app application — clicking "Apply" takes the student to the external site.

---

## Flows

### Internal Scholarship — Agency Side

```text
1. agency-admin or agency-moderator creates a scholarship draft
   POST /api/scholarships
   status = draft (default)
2. They add/edit scholarship steps (at least one required before publishing)
3. When ready, they publish:
   POST /api/scholarships/:id/publish
   status = published
4. Students can now discover and apply
5. When the deadline passes or slots fill, they close it:
   POST /api/scholarships/:id/close
   status = closed — no new applications accepted
```

### External Scholarship — Scraper Side

```text
1. An admin inserts a row in scraper_sources (base_url, scraper_key, cron_schedule)
2. BullMQ schedules a repeatable job using cron_schedule for that source
3. At the scheduled time, the scraper worker:
   a. Loads the scraper_sources row for the active source
   b. Calls the scraper function identified by scraper_key
   c. For each scholarship found:
      - Check if (scraper_source_id, external_id) already exists
      - If yes → update title, description, deadline, eligibility fields
      - If no  → insert new row with type = 'external'
   d. Updates scraper_sources.last_scraped_at = now()
4. Scraped scholarships appear immediately in the student browse list
```

---

## API Routes

### Agency — Scholarship Management

All agency scholarship routes require:
- `requireAuth`
- `requireApprovedAgency` (attached as `req.agency`)

---

#### `POST /api/scholarships`

Create a new internal scholarship as a draft. Only agency-admin and agency-moderators can create.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['create'] })` + `requireApprovedAgency`

**Content-Type:** `multipart/form-data`

**Request fields:**

| Field            | Type     | Required | Notes                                                        |
| ---------------- | -------- | -------- | ------------------------------------------------------------ |
| `title`          | string   | yes      |                                                              |
| `description`    | string   | no       |                                                              |
| `coverImage`     | file     | no       | Uploaded to `scholarship-hunt/scholarships/`                 |
| `amount`         | number   | no       | Scholarship value                                            |
| `currency`       | string   | no       | ISO 3-letter code e.g. `USD`                                 |
| `deadline`       | string   | no       | ISO datetime                                                 |
| `minGpa`         | number   | no       | 0.00 – 4.00                                                  |
| `maxGpa`         | number   | no       | Must be ≥ minGpa                                             |
| `minAge`         | integer  | no       |                                                              |
| `maxAge`         | integer  | no       | Must be ≥ minAge                                             |
| `degreeLevel`    | string   | no       | `diploma`, `bachelor`, `master`, `phd`, `other`              |
| `fieldOfStudy`   | string   | no       | Null means open to all fields                                |
| `nationality`    | string   | no       | Country name/code or `any`                                   |
| `gender`         | string   | no       | `male`, `female`, `any`                                      |
| `financialNeed`  | boolean  | no       | `true` = financial need required                             |
| `steps`          | JSON     | no       | Array of step objects — see below                            |

**`steps` array (optional at create, required before publish):**

```json
[
  { "stepOrder": 1, "title": "Submit Transcript", "description": "...", "requiresDocument": true },
  { "stepOrder": 2, "title": "Interview", "description": "...", "requiresDocument": false }
]
```

**Business rules:**

- `type` is always `internal` — this field is set by the backend, not accepted from input.
- `status` is always `draft` on creation — cannot publish via this route.
- `agency_id` is set from `req.agency.id` — an agency can only post scholarships for itself.
- Steps must have sequential `step_order` starting at 1 with no gaps.
- Steps can be provided at creation or added later via `PUT /api/scholarships/:id`.

**Response `201`:**

```json
{
  "data": {
    "id": "clz...",
    "agencyId": "clz...",
    "title": "Global STEM Scholarship 2025",
    "description": "...",
    "type": "internal",
    "status": "draft",
    "coverImageUrl": null,
    "amount": "5000.00",
    "currency": "USD",
    "deadline": "2025-12-31T23:59:00Z",
    "eligibility": {
      "minGpa": 3.5,
      "maxGpa": null,
      "minAge": null,
      "maxAge": 30,
      "degreeLevel": "bachelor",
      "fieldOfStudy": "Computer Science",
      "nationality": "any",
      "gender": "any",
      "financialNeed": false
    },
    "steps": [
      { "id": "clz...", "stepOrder": 1, "title": "Submit Transcript", "requiresDocument": true }
    ],
    "createdAt": "2025-06-01T10:00:00Z"
  },
  "message": "Scholarship created"
}
```

**Errors:**

| Status | Condition                                             |
| ------ | ----------------------------------------------------- |
| `400`  | Validation failure (Zod)                              |
| `403`  | No create permission or agency not approved           |

---

#### `GET /api/scholarships/agency`

List all scholarships for the current agency (all statuses — draft, published, closed).

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['read'] })` + `requireApprovedAgency`

**Query params:**

| Param    | Type   | Default | Notes                                       |
| -------- | ------ | ------- | ------------------------------------------- |
| `status` | string | —       | Filter by `draft`, `published`, `closed`    |
| `page`   | int    | `1`     |                                             |
| `limit`  | int    | `20`    |                                             |

**Response `200`:**

```json
{
  "data": [ ...scholarship objects ],
  "meta": { "total": 8, "page": 1, "limit": 20 },
  "message": "Scholarships fetched"
}
```

---

#### `GET /api/scholarships/agency/:id`

Get a single scholarship with its steps. Must belong to the current agency.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['read'] })` + `requireApprovedAgency`

**Response `200`:** full scholarship object including `steps[]`.

**Errors:**

| Status | Condition                                             |
| ------ | ----------------------------------------------------- |
| `403`  | Scholarship belongs to a different agency             |
| `404`  | Not found                                             |

---

#### `PUT /api/scholarships/:id`

Update a scholarship. Agency-admin and agency-moderator.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['update'] })` + `requireApprovedAgency`

**Content-Type:** `multipart/form-data`

**Request fields:** all optional — same fields as `POST /api/scholarships`. Steps in the `steps` array **replace** all existing steps for this scholarship.

**Business rules:**

- Cannot update a `closed` scholarship — return `409`.
- Cannot change `type` (always `internal` for agency-created).
- Cannot change `status` via this route — use publish/close endpoints.
- If `coverImage` is provided, delete the old Cloudinary asset and upload the new one.
- If `steps` is provided, existing `scholarship_steps` rows are deleted and re-inserted. This is safe as long as the scholarship has no active applications — if it does, return `409` (cannot change steps after applications exist).

**Response `200`:**

```json
{
  "data": { ...updated scholarship with steps },
  "message": "Scholarship updated"
}
```

**Errors:**

| Status | Condition                                             |
| ------ | ----------------------------------------------------- |
| `400`  | Validation failure                                    |
| `403`  | No permission or different agency                     |
| `404`  | Not found                                             |
| `409`  | Scholarship is closed, or steps change blocked by active applications |

---

#### `DELETE /api/scholarships/:id`

Soft-delete a scholarship. Agency-admin only.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['delete'] })` + `requireApprovedAgency`

**Business rules:**

- Sets `deleted_at = now()`. Not permanently removed.
- Cannot delete a scholarship with `status = published` — close it first.
- Cannot delete a scholarship with active applications (status `pending` or `in_review`).

**Response `200`:**

```json
{
  "data": null,
  "message": "Scholarship deleted"
}
```

**Errors:**

| Status | Condition                                              |
| ------ | ------------------------------------------------------ |
| `403`  | No permission or different agency                      |
| `404`  | Not found                                              |
| `409`  | Scholarship is published — close it first              |
| `409`  | Has active applications — cannot delete                |

---

#### `POST /api/scholarships/:id/publish`

Transition a scholarship from `draft` → `published`.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['publish'] })` + `requireApprovedAgency`

**Business rules:**

- Scholarship must be in `draft` status.
- Must have at least one step defined in `scholarship_steps`.
- Once published, the scholarship is visible to all students in the browse list.

**Response `200`:**

```json
{
  "data": { "id": "clz...", "status": "published" },
  "message": "Scholarship published"
}
```

**Errors:**

| Status | Condition                                           |
| ------ | --------------------------------------------------- |
| `400`  | No steps defined                                    |
| `403`  | No permission or different agency                   |
| `404`  | Not found                                           |
| `409`  | Already published or closed                         |

---

#### `POST /api/scholarships/:id/close`

Transition a scholarship from `published` → `closed`.

**Auth:** `requireAuth` + `requirePermission({ scholarship: ['close'] })` + `requireApprovedAgency`

**Business rules:**

- Scholarship must be in `published` status.
- Closing stops new applications — existing applications remain and continue processing.

**Response `200`:**

```json
{
  "data": { "id": "clz...", "status": "closed" },
  "message": "Scholarship closed"
}
```

**Errors:**

| Status | Condition                           |
| ------ | ----------------------------------- |
| `403`  | No permission or different agency   |
| `404`  | Not found                           |
| `409`  | Not in published status             |

---

### Student — Scholarship Discovery

Student browse routes are public in the sense that they do not require onboarding, but they do require an authenticated session. Applying to a scholarship (in `applications.md`) requires `requireOnboarding`.

---

#### `GET /api/scholarships`

Browse published scholarships. Returns both internal and external.

**Auth:** `requireAuth`

**Query params:**

| Param          | Type    | Notes                                                        |
| -------------- | ------- | ------------------------------------------------------------ |
| `type`         | string  | `internal`, `external`                                       |
| `degreeLevel`  | string  | Filter by eligibility degree level                           |
| `fieldOfStudy` | string  | Case-insensitive partial match                               |
| `nationality`  | string  | Match `any` + exact country                                  |
| `deadline`     | string  | ISO date — only scholarships with deadline ≥ this date       |
| `minAmount`    | number  | Filter by scholarship amount                                 |
| `search`       | string  | Full-text search on title + description                      |
| `page`         | int     | Default `1`                                                  |
| `limit`        | int     | Default `20`, max `100`                                      |
| `sortBy`       | string  | `deadline`, `amount`, `createdAt` — default `createdAt`      |
| `sortOrder`    | string  | `asc`, `desc` — default `desc`                               |

**Business rules:**

- Internal scholarships: only `status = published` and `deleted_at IS NULL`.
- External scholarships: always included (no status field applies) and `deleted_at IS NULL`.
- Expired scholarships (deadline < now) are still returned unless filtered by `deadline`.

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "title": "Global STEM Scholarship 2025",
      "type": "internal",
      "status": "published",
      "coverImageUrl": "https://...",
      "amount": "5000.00",
      "currency": "USD",
      "deadline": "2025-12-31T23:59:00Z",
      "agency": { "id": "clz...", "name": "Global Scholars Foundation", "logoUrl": "https://..." },
      "eligibility": {
        "degreeLevel": "bachelor",
        "fieldOfStudy": "Computer Science",
        "nationality": "any",
        "gender": "any",
        "minGpa": 3.5,
        "financialNeed": false
      }
    }
  ],
  "meta": { "total": 42, "page": 1, "limit": 20 },
  "message": "Scholarships fetched"
}
```

---

#### `GET /api/scholarships/:id`

Get full details for a single scholarship, including steps (internal only) and agency info.

**Auth:** `requireAuth`

**Business rules:**

- Internal: must be `published` (non-agency users cannot see drafts or closed scholarships).
- External: always accessible.

**Response `200`:**

```json
{
  "data": {
    "id": "clz...",
    "title": "Global STEM Scholarship 2025",
    "type": "internal",
    "status": "published",
    "description": "...",
    "coverImageUrl": "https://...",
    "amount": "5000.00",
    "currency": "USD",
    "deadline": "2025-12-31T23:59:00Z",
    "agency": { "id": "clz...", "name": "...", "logoUrl": "..." },
    "eligibility": { ... },
    "steps": [
      { "id": "clz...", "stepOrder": 1, "title": "Submit Transcript", "description": "...", "requiresDocument": true },
      { "id": "clz...", "stepOrder": 2, "title": "Interview", "description": "...", "requiresDocument": false }
    ]
  },
  "message": "Scholarship fetched"
}
```

**Errors:**

| Status | Condition                                         |
| ------ | ------------------------------------------------- |
| `401`  | Not authenticated                                 |
| `403`  | Student trying to view a draft/closed scholarship |
| `404`  | Not found or soft-deleted                         |

---

## External Scholarship Scraper

### Architecture

```text
Admin inserts a scraper_sources row
         │
         ▼
BullMQ scraper queue
  → addCronRepeatableJob(sourceId, cronSchedule)
         │
         ▼  (at cron time)
ScraperWorker processes job:
  1. Load scraper_sources row by id
  2. Call scraperFunctions[source.scraperKey](source)
  3. Receive array of raw scholarship objects from scraper function
  4. For each:
       db.insert(scholarships)
         .values({ ..., type: 'external', scraperSourceId, externalId })
         .onConflictDoUpdate({
           target: [scholarships.scraperSourceId, scholarships.externalId],
           set: { title, description, deadline, updatedAt }
         })
  5. Update scraper_sources.last_scraped_at = now()
```

### Deduplication

The `scholarships` table has a unique index on `(scraper_source_id, external_id)`. On each scrape run, `INSERT ... ON CONFLICT DO UPDATE` is used — new scholarships are inserted, existing ones have their fields refreshed. No duplicate rows are ever created.

`external_id` is whatever identifier the source site uses (e.g. a slug, a numeric ID in the URL, a hash of title+deadline).

### Scraper Functions

Each source has a `scraper_key` (e.g. `"scholarshipcom"`, `"fastweb"`). The worker resolves the function from a registry:

```ts
// src/workers/scraper/scrapers/index.ts
export const scraperFunctions: Record<string, ScraperFn> = {
  scholarshipcom: scrapeScholarshipCom,
  fastweb: scrapeFastweb,
}
```

Adding a new source requires:
1. Writing a new scraper function in `src/workers/scraper/scrapers/`.
2. Registering it in the index above.
3. Inserting a `scraper_sources` row pointing to the new `scraper_key`.

No deploy needed to add a new cron schedule or activate/deactivate a source — toggle `is_active` in the DB.

### Scraper Job Registration

At server startup, the scheduler reads all active `scraper_sources` rows and registers repeatable BullMQ jobs:

```ts
// src/workers/scraper/scheduler.ts (to be created)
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

---

### Admin — Scraper Sources

> Admin routes for managing scraper sources. Require `user.role = 'admin'`.

#### `GET /api/admin/scraper-sources`

List all scraper sources.

**Response `200`:**

```json
{
  "data": [
    {
      "id": "clz...",
      "name": "Scholarship.com",
      "baseUrl": "https://www.scholarship.com",
      "scraperKey": "scholarshipcom",
      "cronSchedule": "0 0 * * *",
      "isActive": true,
      "lastScrapedAt": "2025-06-01T00:00:00Z"
    }
  ],
  "message": "Scraper sources fetched"
}
```

---

#### `POST /api/admin/scraper-sources`

Add a new scraper source. Immediately registers the cron job in BullMQ.

**Request body:**

```json
{
  "name": "Fastweb",
  "baseUrl": "https://www.fastweb.com",
  "scraperKey": "fastweb",
  "cronSchedule": "0 2 * * *",
  "isActive": true
}
```

**Response `201`:** new scraper source object.

**Errors:**

| Status | Condition                            |
| ------ | ------------------------------------ |
| `400`  | Invalid cron expression or missing fields |
| `409`  | `base_url` already exists            |

---

#### `PATCH /api/admin/scraper-sources/:id`

Update `isActive`, `cronSchedule`, or `scraperKey`. Reschedules the BullMQ job if `cronSchedule` or `isActive` changes.

**Business rules:**

- Setting `isActive = false` removes the repeatable job from BullMQ.
- Setting `isActive = true` re-registers the job.

**Response `200`:** updated scraper source object.

---

## Module Location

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
    └── scholarshipcom.ts   ← example scraper

src/app/admin/scraper-sources/
├── scraper-sources.route.ts
├── scraper-sources.controller.ts
└── scraper-sources.service.ts
```

`/api/scholarships` → registered from `scholarships` module.
`/api/admin/scraper-sources` → registered from `admin/scraper-sources` module.
