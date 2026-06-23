# ADR 0003 — PostgreSQL + Prisma

## Context

The platform's data (users, scholarships, applications, chat threads, notifications) is highly relational — foreign keys, cascading relationships, and join-heavy queries are the norm. The team has intermediate backend experience and needs a reliable ORM with strong TypeScript support.

## Decision

Use PostgreSQL as the database and Prisma as the ORM.

## Consequences

- **Strong relational model.** Foreign keys, constraints, and join queries are well-supported by PostgreSQL.
- **Prisma-generated types.** Prisma generates a typed client from the schema, providing database-level type safety inside `apps/api` without manual effort.
- **Migration management.** `prisma migrate` handles schema evolution with a version-controlled migration history, making incremental changes safe and reviewable.
- **Intermediate-friendly.** Prisma's declarative schema and generated client lower the complexity compared to raw SQL or low-level query builders.
- **Prisma and Zod coexist.** Prisma types are used internally in `apps/api`; Zod schemas in `packages/shared` are the outward-facing contract. Keeping the two in sync is the main ongoing maintenance burden — a schema change requires updating both the Prisma model and the corresponding Zod schema.
