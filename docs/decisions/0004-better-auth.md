# ADR 0004 — Better Auth for Authentication

## Context

The platform needs sign-up, log-in, session management, and role-based access control for three distinct roles (student, agency, admin). The options were hand-rolling auth with Passport.js strategies, using a hosted provider (e.g. Clerk), or adopting a self-hosted library such as Better Auth.

## Decision

Use Better Auth instead of hand-rolling authentication.

## Consequences

- **Reduced boilerplate.** Better Auth handles password hashing, session lifecycle, and token management out of the box.
- **Clean role mapping.** Better Auth maps cleanly to the three roles, storing the role on the `User` record and exposing it on the session context consumed by tRPC middleware.
- **Runs in Express.** Better Auth integrates as Express middleware, fitting naturally into the existing API server without requiring a separate auth service.
- **Less control over internals.** Using a library means accepting its session model and extension points. Edge cases may require working within its abstractions rather than around them.
- **Alumni is not a Better Auth role.** Alumni status is represented by the presence of an `AlumniProfile` record, not a fourth role in the auth system. This keeps the auth layer simple while correctly supporting the derived status — checking "is this user an alumni?" means querying for `AlumniProfile`, not reading `User.role`.
