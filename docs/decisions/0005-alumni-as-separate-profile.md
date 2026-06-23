# ADR 0005 — Alumni as a Separate `AlumniProfile` Entity

## Context

Once a student is reported as selected and self-confirms, they gain alumni capabilities: discoverability for consults, an advising bio, and subject-area fields. The simplest implementation would be a boolean flag (e.g. `isAlumni`) on `StudentProfile`, or a fourth `alumni` value added to `User.role`.

## Decision

Represent alumni as a separate `AlumniProfile` entity rather than a boolean flag or an additional role value.

## Consequences

- **Alumni carry advising-relevant fields** (`bio`, `fieldsCanAdvise`, `isAvailableForConsult`) without cluttering `StudentProfile` with nullable columns that are meaningless for non-alumni students.
- **Verifiable link to the won scholarship and awarding agency.** `AlumniProfile` stores `scholarshipId` and `agencyId`, both auto-populated from the triggering `Application`. This creates a tamper-evident record of how alumni status was earned — it cannot be fabricated without a real Application chain.
- **Creation enforces the chain.** `AlumniProfile` can only be created when an `Application` with `isReported = true` exists for that student. The sequence (Accepted → reported → self-confirmed → AlumniProfile created) cannot be short-circuited.
- **`User.role` remains `student`.** The auth system stays simple at three roles, not four. Alumni capability is checked by querying for the presence of an `AlumniProfile`, keeping the role semantics clean.
- **Slightly more complex queries.** Checking "is this user an alumni?" requires a join or a secondary lookup rather than reading a single boolean. This is an acceptable tradeoff given the correctness and structural benefits above.
