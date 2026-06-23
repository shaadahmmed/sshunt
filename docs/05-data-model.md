# Data Model

This is the logical model to be implemented in Prisma. All types and validation rules derive from matching Zod schemas in `packages/shared`.

---

## Entities

### User

Base account record for every user. Holds the auth identity and role.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| email | string | unique |
| passwordHash | string | managed by Better Auth |
| role | enum: `student \| agency \| admin` | **alumni is not a role here** |
| createdAt | DateTime | |

**Relationships**
- 1–1 → `StudentProfile` (when role = student)
- 1–1 → `AlumniProfile` (nullable; present only when alumni status is granted; coexists with StudentProfile)
- 1–1 → `Agency` (when role = agency)
- 1–many → `Application`
- 1–many → `Document`
- 1–many → `ManualTrack`
- 1–many → `Notification`

---

### StudentProfile

One record per student user. Contains all matchable and preference data.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| userId | string | → User |
| fullName | string | |
| fieldOfStudy | string | |
| degreeLevel | string | e.g. bachelor, master, phd |
| cgpa | float | |
| country | string | |
| *additional preference / eligibility fields* | | e.g. language, citizenship |
| emailNotificationsOptIn | boolean | default false |

**Relationships**
- → `User`

---

### AlumniProfile

Created when a student self-confirms alumni status. The user retains their `StudentProfile`.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| userId | string | → User |
| scholarshipId | string | → Scholarship (the won scholarship); auto-populated from triggering Application |
| agencyId | string | → Agency (the awarder); auto-populated from triggering Application |
| bio | string | nullable |
| fieldsCanAdvise | string[] | areas the alumni can advise on |
| isAvailableForConsult | boolean | default true; toggle is Later but the field exists now |
| createdAt | DateTime | |

**Relationships**
- → `User`
- → `Scholarship`
- → `Agency`

---

### Agency

One record per agency user. Represents the organization.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| userId | string | → User |
| name | string | |
| description | string | |
| orgDocuments | string[] | URLs / keys to submitted org documents |
| status | enum: `pending \| active \| rejected` | |
| rejectionNote | string | nullable |
| createdAt | DateTime | |

**Relationships**
- → `User`
- 1–many → `Scholarship` (platform scholarships only; external scholarships have no Agency)
- 1–many → `BlogPost`

---

### Scholarship

Posted by an agency (platform) or ingested by the scraper (external).

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| agencyId | string | nullable; null for external scholarships |
| source | enum: `platform \| external` | |
| title | string | |
| description | string | |
| fieldOfStudy | string | |
| minCgpa | float | |
| degreeLevel | string | |
| country | string | |
| amount | string | |
| deadline | DateTime | |
| reapplyAllowed | boolean | |
| externalUrl | string | nullable; set for external scholarships |
| status | enum: `open \| closed` | |
| createdAt | DateTime | |

> **Expiry is derived at read time** when `deadline < now`. No background job updates the `status` field for this.

**Relationships**
- → `Agency` (nullable)
- 1–many → `ScholarshipRequirement`
- 1–many → `Application`

---

### ScholarshipRequirement

The agency's custom per-scholarship fields and documents collected at apply time.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| scholarshipId | string | → Scholarship |
| label | string | display name of the field |
| type | enum: `text \| number \| file \| ...` | |
| required | boolean | |

**Relationships**
- → `Scholarship`

---

### Application

A student applying to a platform scholarship.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| studentId | string | → User.id |
| scholarshipId | string | → Scholarship |
| status | enum: `submitted \| under_review \| paper_processing \| accepted \| rejected` | |
| isReported | boolean | true when agency reports student as selected |
| createdAt | DateTime | |
| updatedAt | DateTime | |

> **Reapply creates a new Application row** each attempt — the old row is never mutated.

**Relationships**
- → `User` (student)
- → `Scholarship`
- 1–many → `ApplicationAnswer`
- 1–1 → `ChatThread` (application-scoped)

---

### ApplicationAnswer

The student's submitted values for a scholarship's custom requirements.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| applicationId | string | → Application |
| requirementId | string | → ScholarshipRequirement |
| value | string | nullable; used for text / number answers |
| fileId | string | nullable; → Document; used for file answers |

**Relationships**
- → `Application`
- → `ScholarshipRequirement`
- → `Document` (nullable)

---

### Document

Uploaded files (transcripts, IDs, custom documents).

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| ownerUserId | string | → User |
| fileUrl | string | local path in dev; S3-compatible key in production |
| originalName | string | |
| uploadedAt | DateTime | |

**Relationships**
- → `User`

---

### ManualTrack

A student's self-managed record for an external scholarship they are tracking.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| studentId | string | → User.id |
| scholarshipId | string | → Scholarship (must be source = external) |
| selfStatus | enum: `interested \| applied \| accepted \| ...` | entirely self-reported |
| notes | string | nullable |
| updatedAt | DateTime | |

**Relationships**
- → `User` (student)
- → `Scholarship` (external only)

---

### BlogPost

Authored by an agency.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| agencyId | string | → Agency |
| title | string | |
| body | string | |
| publishedAt | DateTime | nullable; set when status becomes published |
| status | enum: `draft \| published` | |

**Relationships**
- → `Agency`

---

### ChatThread

A conversation container scoped by context (application or consult).

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| context | enum: `application \| consult` | |
| applicationId | string | nullable; set for application-scoped threads |
| studentId | string | → User.id |
| counterpartyId | string | → User.id; the agency user (application context) or alumni user (consult context) |
| createdAt | DateTime | |

> **One ChatThread per application.** Enforced in application logic.

**Relationships**
- → `Application` (nullable)
- → `User` (student)
- → `User` (counterparty)
- 1–many → `ChatMessage`

---

### ChatMessage

A single message within a thread.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| threadId | string | → ChatThread |
| senderUserId | string | → User |
| body | string | |
| sentAt | DateTime | |
| readAt | DateTime | nullable; set when the recipient reads the message |

**Relationships**
- → `ChatThread`
- → `User` (sender)

---

### Notification

In-app notification; email sent additionally if the student has opted in.

| Field | Type | Notes |
| --- | --- | --- |
| id | string (UUID) | PK |
| userId | string | → User |
| type | string | notification type identifier |
| message | string | notification body or structured payload |
| read | boolean | default false |
| createdAt | DateTime | |

**Relationships**
- → `User`

---

## Relationships Summary

- `User` 1–1 `StudentProfile` (if role = student)
- `User` 1–1 `AlumniProfile` (nullable; coexists with StudentProfile when alumni status is granted)
- `User` 1–1 `Agency` (if role = agency; admins have neither profile)
- `Agency` 1–many `Scholarship` (platform scholarships only; external scholarships have no agency)
- `Scholarship` 1–many `ScholarshipRequirement`
- `Scholarship` 1–many `Application`
- `User` (student) 1–many `Application`; enforce in logic: one active application per student per scholarship unless reapply is allowed
- `Application` 1–many `ApplicationAnswer`; each `ApplicationAnswer` → one `ScholarshipRequirement` and optionally → one `Document`
- `User` 1–many `Document`
- `User` (student) 1–many `ManualTrack`; each → one external `Scholarship`
- `Agency` 1–many `BlogPost`
- `ChatThread` 1–many `ChatMessage`; a thread links a student with either an agency (application context) or an alumni (consult context)
- `AlumniProfile` → `Scholarship` (won) and → `Agency` (awarder), both derived from the triggering Application
- `User` 1–many `Notification`

---

## Key Constraints

1. **All student references use `User.id`** (not `StudentProfile.id`).
2. **Reapply creates a new `Application` row** — the old row is not updated or deleted.
3. **One `ChatThread` per application** — enforced in application logic.
4. **Scholarship expiry is derived at read time** (`deadline < now`) — no background job changes the `status` field for this.
5. **`AlumniProfile.scholarshipId` and `agencyId` are auto-populated** from the triggering `Application` and are never entered manually by the student.
