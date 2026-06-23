# ADR 0001 — Use tRPC Over Plain REST

## Context

The platform needs a typed API layer between the Express backend and the TanStack Start frontend. The options were plain REST with OpenAPI codegen, GraphQL, or tRPC — all capable of providing type safety across the boundary.

## Decision

Use tRPC, running on top of Express, as the API layer.

## Consequences

- **End-to-end type safety with no codegen.** tRPC infers types from the router definitions; the client has full type information without a separate build or generation step.
- **Shared Zod schemas.** Input and output validators in tRPC procedures reference the same Zod schemas defined in `packages/shared`, keeping the API contract and frontend forms in sync automatically.
- **Express flexibility retained.** tRPC adapts to Express, so non-tRPC concerns (file upload endpoints, auth callbacks from Better Auth) can coexist in the same server without friction.
- **Learning curve.** tRPC is less widely known than REST; new contributors need to learn it. This cost is accepted in exchange for the strong type-safety benefit and the elimination of a codegen step.
