# Features

Features are grouped by role and tagged **[MVP]** or **[Later]**.

---

## Student

### MVP

- Sign up / log in
- Onboarding: collect core profile and preferences (field of study, degree level, CGPA, country, etc.)
- Edit profile
- Matched scholarship recommendations (platform scholarships only)
- Browse and search all scholarships, including external ones
- View scholarship detail
- Apply to a platform scholarship — submit custom fields + upload documents — gated by a hard eligibility check
- Track application status through the pipeline
- Manually track an external scholarship on profile
- Application-scoped chat with the agency (both directions)
- In-app notifications
- Self-confirm alumni status after being reported as selected

### Later

- Email notifications (opt-in)
- General / FAQ chat with an agency outside an application
- Reapply flow when the scholarship permits it
- Bookmarked / saved scholarships

---

## Alumni

### MVP

- Alumni profile and status (coexists with Student profile)
- Discoverable for consults
- Free in-app consult chat with students

### Later

- Availability / "open to consults" toggle
- Consult history

---

## Agency

### MVP

- Sign up (enters pending review, not public)
- Log in
- Create and edit scholarships with fixed fields + custom required fields/documents
- Set and extend deadlines
- Mark reapply allowed: yes / no
- View applications to own scholarships
- Move applications through the pipeline / request documents / reject
- Chat with applicants
- Report a student as selected
- Write and publish blog posts

### Later

- Multiple staff accounts with roles (owner / moderator / reviewer)
- General / FAQ chat handling
- Analytics on scholarships and applicants

---

## Admin

### MVP

- Review agency signups: approve or reject
- Request resubmission of specific info/documents from a rejected agency
- View platform data (users, agencies, scholarships, applications)

### Later

- Moderate blog posts and consults
- Handle disputes (e.g. agency ghosting an application)
- Manage the scraping system

---

## System / Background

### MVP

- Scraper pulling external scholarships (small scale; can be run manually)
- Rule-based matching engine comparing student profile against scholarship fixed requirements
- Deadline awareness: expired scholarships locked/hidden, derived at read time (no background job)

### Later

- Scheduled automatic re-scraping and dead-link cleanup
- De-duplication of scraped vs. agency-posted scholarships
- Scraped scholarships appearing in recommendations
- Smarter / weighted matching
