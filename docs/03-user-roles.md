# User Roles

---

## Permissions Matrix

| Capability | Student | Agency | Admin |
| --- | :---: | :---: | :---: |
| Sign up / log in | ✓ | ✓ | ✓ |
| Complete onboarding profile | ✓ | — | — |
| Edit own profile | ✓ | ✓ | — |
| Create / edit scholarships | — | ✓ own only | — |
| Set / extend scholarship deadline | — | ✓ own only | — |
| Publish blog posts | — | ✓ own agency | — |
| Browse all scholarships (platform + external) | ✓ | — | ✓ |
| Search all scholarships | ✓ | — | ✓ |
| Receive matched scholarship recommendations | ✓ | — | — |
| Apply to a platform scholarship | ✓ | — | — |
| Upload documents for an application | ✓ | — | — |
| Track application status | ✓ | — | — |
| Manually track an external scholarship | ✓ | — | — |
| View applications to own scholarships | — | ✓ own agency | ✓ |
| Move application through the pipeline | — | ✓ own agency | — |
| Reject an application | — | ✓ own agency | — |
| Report a student as selected | — | ✓ accepted applicants only | — |
| Self-confirm alumni status | ✓ if reported selected | — | — |
| Application-scoped chat | ✓ | ✓ | — |
| Consult chat (initiate, as student) | ✓ | — | — |
| Consult chat (receive, as alumni) | Alumni only | — | — |
| In-app notifications | ✓ | ✓ | ✓ |
| View own student private data | ✓ | — | — |
| View any student's private data | — | Applicants only (per scholarship) | ✓ |
| Review agency signups (approve / reject) | — | — | ✓ |
| Request agency resubmission | — | — | ✓ |
| View all platform data | — | — | ✓ |

---

## Explicit Role Rules

**Alumni is an added status, not a role.** A user with alumni status retains their `StudentProfile` and additionally gains an `AlumniProfile`. `User.role` remains `student`; alumni capability is derived entirely from the presence of an `AlumniProfile` record.

**Admin is the only role that can view a student's private data without an application existing.** No other role can access student private data unless a concrete application relationship exists between that student and the viewing party.

**An agency can view a student's private data only after that student has applied to one of the agency's scholarships.** Access is strictly scoped: only that applicant's data, only for the scholarship applied to, only by that specific agency.

**Agency staff is single-login for MVP.** Multi-staff roles (owner / moderator / reviewer) are a Later feature.

**Only an applicant with an Accepted application can be reported as selected by an agency.** The "report as selected" action is blocked for applications in any other status: submitted, under_review, paper_processing, or rejected.
