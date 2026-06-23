# Roadmap

Build phases in strict order. Do not start a phase until the previous phase's "Done when" condition is fully met.

---

## Phase 0 — Scaffold

Set up the monorepo foundation: pnpm workspaces + Turborepo, `packages/shared` (Zod), `packages/tsconfig`, root Biome config, Prisma init, an empty Express + tRPC server, and an empty TanStack Start app.

**Done when:**
- `pnpm dev` boots the empty API (Express + tRPC) and the empty web app without errors.
- Prisma connects to a local PostgreSQL instance.
- `pnpm check` (Biome) passes with no errors.
- `packages/shared` and `packages/tsconfig` resolve correctly in both apps.

---

## Phase 1 — Auth, Roles, Agency Review

Implement Better Auth with three roles. Agency signup lands in `pending`. Admin can approve or reject. A rejected agency can resubmit.

**Done when:**
- All three roles (student, agency, admin) can sign up and log in.
- A new agency starts in `pending` status and is not publicly visible.
- An admin can approve an agency (status → `active`) or reject it (status → `rejected`, with an optional rejection note).
- A rejected agency can fix its info and resubmit, re-entering the review queue.

---

## Phase 2 — Profiles + Scholarship CRUD

Student onboarding and profile editing. Agency scholarship creation and editing with fixed fields, custom requirements, and deadlines.

**Done when:**
- A student can complete onboarding and edit their profile.
- An active agency can create a scholarship with all fixed fields, add custom required fields/documents, and set a deadline it can later extend.

---

## Phase 3 — Browse / Search + Matching + Eligibility Gate

Student-facing scholarship discovery: matched recommendations, browsing, searching, and the hard eligibility gate.

**Done when:**
- Students see matched scholarship recommendations (platform scholarships only).
- Students can browse and search all scholarships, including external ones.
- The hard eligibility gate blocks an ineligible student from applying and shows the reason.

---

## Phase 4 — Applications Pipeline

Full apply flow: custom field submission, document upload, status pipeline, agency-side review.

**Done when:**
- A student can apply with custom field answers and document uploads.
- Status progresses through: `submitted` → `under_review` → `paper_processing` → `accepted` / `rejected`.
- The agency can see the applicant's private data only after that student has applied.
- Rejection is possible at any pipeline step.
- Reapply creates a new `Application` row (the old row is not mutated).

---

## Phase 5 — Chat + Notifications

Application-scoped chat between students and agencies. In-app notifications on every status change. Email notifications for opted-in students.

**Done when:**
- Application-scoped chat works in both directions (student ↔ agency).
- In-app notifications fire on every application status change.
- Email notifications fire for students who have opted in.

---

## Phase 6 — Alumni + Consults

Full alumni promotion chain and alumni-to-student consult chat.

**Done when:**
- An agency can report an accepted student as selected.
- The student sees a self-confirm prompt and can confirm.
- On confirmation, an `AlumniProfile` is auto-created with `scholarshipId` and `agencyId` carried from the triggering `Application`.
- Other students can open a free consult chat with an alumni.

---

## Phase 7 — Blog Posts

Agency blog authoring and student-facing blog reading.

**Done when:**
- An active agency can draft and publish blog posts.
- Students (and visitors) can read published blog posts.

---

## Phase 8 — Scraper + External Scholarships + Manual Tracker

External scholarship ingestion, display, redirect, and student-side manual tracking.

**Done when:**
- External scholarships appear in search and browse, clearly flagged as **External**.
- Opening an external scholarship redirects to its source URL; no on-platform apply is possible.
- Students can add an external scholarship to a personal manual tracker and update a self-managed status.
