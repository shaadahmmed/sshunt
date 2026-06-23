# ADR 0002 — Zod Schemas as the Single Source of Truth in `packages/shared`

## Context

Both the API and the web frontend need to validate data and reference types for the same entities (users, scholarships, applications, etc.). Without a shared source, types and validation rules risk drifting apart over time — a form may accept values the API rejects, or vice versa.

## Decision

Define all entities as Zod schemas in `packages/shared`. TypeScript types are inferred from these schemas using `z.infer<>`. The same schemas are imported by:

- tRPC procedure `.input()` / `.output()` validators in `apps/api`
- TanStack Form validators in `apps/web`

Hand-written TypeScript interfaces that duplicate a schema's shape are forbidden. A new entity may not be used anywhere until its Zod schema exists in `packages/shared`.

## Consequences

- **One source of truth** for both shape and validation. A change to a schema propagates automatically to both the API contract and the form validators.
- **No type drift.** The TypeScript compiler enforces consistency between the API and the UI; divergence is a compile error, not a runtime surprise.
- **`packages/shared` is a hard dependency** for both apps. It must be built before them — handled automatically by Turborepo's `dependsOn: ["^build"]` configuration.
- **Discipline required.** The rule that no type is hand-written must be enforced in code review; the compiler cannot catch every violation (e.g. a manually typed constant that happens to match a schema field).
