# Product Overview

Scholarship Hunt is a web platform connecting students with scholarships through a self-sustaining loop: students discover and apply for scholarships, successful students become alumni, and alumni mentor the next generation.

---

## Roles and Statuses

The platform has three user roles — **Student**, **Agency**, and **Admin** — plus a derived status, **Alumni**.

### Student

Students onboard with core profile data and preferences (field of study, degree level, CGPA, country, etc.) and receive matched scholarship recommendations. They can also freely browse and search all scholarships, including external ones scraped from other sources. Scraped external scholarships redirect to their original source link but can be manually tracked on the student's profile.

Students apply to on-platform scholarships through a structured pipeline:

```
submitted → under_review → paper_processing → accepted / rejected
```

Rejection is possible at any step. Reapply is allowed only if the scholarship explicitly permits it. Eligibility against a scholarship's fixed requirements is a **hard gate** — ineligible students cannot apply, and the reason is shown.

A student's private data is visible only to admins and to the specific agency a student has applied to. Otherwise it is hidden.

### Agency

Agencies sign up and enter a non-public admin review queue. Once approved by an admin, they become active and can post scholarships and blog posts.

Each scholarship has fixed fields (title, field of study, min CGPA, degree level, country, amount, deadline, reapply-allowed) plus the agency's own custom required fields and documents collected at apply time. Deadlines are mandatory and can be extended by the agency at any time.

Agencies manage the application pipeline for their own scholarships: reviewing submissions, requesting document corrections, and ultimately accepting or rejecting applicants. Chat with applicants opens the moment an application is submitted.

An agency can **report a student as selected**, but only for an applicant whose status is Accepted. This action triggers the alumni promotion flow.

### Admin

Admins review agency signups and can approve or reject them, optionally requesting resubmission of specific documents or information. Admins can view all platform data. An admin is the only role that can view a student's private data without an application existing.

### Alumni

Alumni is an **added status, not a separate role**. A student gains alumni status through the enforced chain:

1. The student has an Accepted application.
2. The agency reports them as selected.
3. The student self-confirms.

On confirmation an `AlumniProfile` is created. The user retains their `StudentProfile`. Alumni are discoverable by other students for free in-app consult chats.

---

## Application Pipeline

```
submitted → under_review → paper_processing ↔ (chat: request corrections)
                                    ↓
                            accepted / rejected   ← possible at any step
                                    ↓
                  (accepted only) agency reports student as selected
                                    ↓
                          student self-confirms
                                    ↓
                    AlumniProfile auto-created (scholarshipId + agencyId
                    carried from the triggering Application)
```

---

## Notifications

Notifications are delivered in-app. Students can additionally opt in to email notifications.

---

## External Scholarships

External scholarships are ingested by a scraper. They appear in browse and search flagged as **External** but are not included in matched recommendations (MVP). Selecting one redirects to the original source link; no on-platform application is possible. Students may manually add an external scholarship to a personal tracker and self-manage a status (interested / applied / accepted), which is entirely self-reported.
