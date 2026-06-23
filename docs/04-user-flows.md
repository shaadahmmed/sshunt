# User Flows

---

## Flow 1 — Student Applies to an On-Platform Scholarship

1. Student logs in and lands on their dashboard, which shows matched scholarship recommendations.
2. Student opens a scholarship detail page.
3. **Eligibility gate:** the system checks the student's profile against the scholarship's fixed requirements.
   - If **not eligible**: the Apply button is blocked and the reason is shown.
   - If the scholarship is reapply-allowed and the student was previously rejected: prior-rejection context is noted on the page.
   - If **eligible**: the Apply button is enabled.
4. Student clicks Apply; a form loads with the agency's custom required fields and document upload slots.
5. Student fills in fields and uploads documents, then submits.
6. An `Application` is created with status `submitted`. Only from this moment can the agency see this student's private data.
7. Student is notified; the application appears in their tracker.
8. Agency moves the application to `under_review` → student is notified.
9. If documents need corrections, agency sets status to `paper_processing` and messages the student via chat requesting corrections. Student re-uploads. This loop continues until resolved.
10. Agency decides at any step:
    - **Rejected** → student is notified; a reapply option appears if the scholarship permits it.
    - **Accepted** → student is notified.
11. Agency reports the student as selected (only possible for an Accepted application).
12. Student sees a self-confirm prompt on their dashboard.
13. Student confirms → alumni status is granted and an `AlumniProfile` is auto-created.

---

## Flow 2 — Agency from Signup to Handling Applications

1. Agency signs up, submitting org details and documents.
2. Account is created with status `pending`. The agency is not public and cannot post.
3. Admin reviews the submission.
   - **Approved** → agency status becomes `active`; agency is now public and can create scholarships and blog posts.
   - **Rejected** → agency is notified with an optional rejection note; agency can fix info and resubmit. Resubmission re-enters the review queue with prior rejection context visible to the admin.
4. Active agency creates a scholarship: fixed fields (title, field of study, min CGPA, degree level, country, amount, deadline, reapply-allowed) plus any custom required fields/documents.
5. Active agency can also write and publish blog posts.
6. Scholarship goes live and becomes matchable and browsable by students.
7. Agency views applications per scholarship. Opening an application reveals that applicant's private data.
8. Agency moves applications through the pipeline:
   - `submitted` → `under_review`
   - `under_review` → `paper_processing` ↔ chat with applicant (request / receive document corrections)
   - At any step → `accepted` or `rejected`
9. For an accepted student, agency reports them as selected → alumni eligibility is triggered for that student.
10. Agency can extend a scholarship's deadline at any time.

---

## Flow 3 — Alumni Promotion and Mentoring

1. Agency reports an accepted student as selected (`isReported = true` on the Application).
2. Student sees a self-confirm prompt on their dashboard.
3. Student confirms → an `AlumniProfile` is created; the user retains their `StudentProfile`.
4. Alumni becomes discoverable to other students for consult chats.
5. A student opens a consult chat with an alumni.
6. Free in-app chat begins. (Availability toggle is a Later feature.)

---

## Flow 4 — Admin Agency Review and Oversight

1. Admin opens the agency review queue, listing all agencies in `pending` status.
2. Admin inspects submitted org details and documents.
3. Admin decides:
   - **Approve** → agency status becomes `active`; agency is now live.
   - **Reject** → admin optionally requests specific resubmission (additional docs or info); agency is notified and may resubmit, re-entering the queue.
4. Admin can view all platform data (users, agencies, scholarships, applications) and is the only role able to see a student's private data without an application existing.
5. *(Later: admin moderates blog posts and consults, handles disputes, manages the scraper.)*

---

## Flow 5 — External (Scraped) Scholarship

1. Scraper ingests external scholarships (small scale; can be run manually for MVP).
2. External scholarships appear in browse and search, clearly flagged as **External**.
3. Student opens an external scholarship's detail page; the page indicates it is external.
4. The available action is **Redirect** — opens the source URL in a new tab. No on-platform application is possible.
5. Student may optionally add the scholarship to a personal manual tracker on their profile.
6. Student sets and updates a self-managed status on the tracker entry: `interested` / `applied` / `accepted`. This is entirely self-reported; the platform does not verify it.

---

## Enforced Alumni Chain

No step in the following sequence may be skipped:

```
Accepted Application
        ↓
Agency sets isReported = true
(only possible for Accepted applications)
        ↓
Student self-confirms
        ↓
AlumniProfile auto-created, carrying
  scholarshipId → from the triggering Application
  agencyId      → from the triggering Application
```

`AlumniProfile.scholarshipId` and `AlumniProfile.agencyId` are always auto-populated from the triggering Application. They are never typed in by the student.
