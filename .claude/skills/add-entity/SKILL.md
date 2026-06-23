---
name: add-entity
description: Invoke when adding a new domain entity or data model to Scholarship Hunt (for example any of the 14 entities in docs/05-data-model.md), or when adding fields or relations to an existing domain entity. Do NOT use this skill for auth-related tables.
---

Adding a new entity is not just a database task. It is a chain: Zod schema → Prisma model → migration → tRPC router → web wiring. The chain has one rule that overrides everything else — the Zod schema in `packages/shared` is the single source of truth, and nothing downstream moves until it is approved.

Follow these steps in strict order. Do not skip steps. Do not reorder them.

---

## Critical Boundary — Better Auth Owns the Auth Tables

The `User` model and all auth-related tables (`session`, `account`, `verification`, and anything added by Better Auth plugins) are generated and owned by the Better Auth CLI. This skill must never create, rename, or rewrite those models, and must never hand-edit generated auth fields.

Domain entities reference the user only by adding a relation field (e.g. `userId`) that points at the Better-Auth-owned `User` model. When a domain entity needs to link to a user, add the relation on the domain side only — treat `User` as a given.

If a change appears to require modifying `User` itself, stop and ask the human instead of editing it.

---

## Step 1 — Read Before Writing Anything

Read these two documents before touching a single file:

- `docs/05-data-model.md` — the entity's fields, relationships, and constraints
- `docs/07-conventions.md` — naming rules, file placement, and validation patterns

Do not improvise fields that are not in the data model. If a field is missing, ambiguous, or conflicts with another entity's constraints, ask the human before proceeding. A wrong schema at this step poisons every layer below it.

---

## Step 2 — Write the Zod Schema in `packages/shared` First

The Zod schema is the single source of truth. It must exist before anything else.

- Create the schema file at `packages/shared/src/schemas/<entity-name>.ts`
- Define the entity as a Zod schema following the naming convention: `<EntityName>Schema`
- Infer the TypeScript type immediately below the schema: `export type EntityName = z.infer<typeof EntityNameSchema>`
- Export both from `packages/shared/src/index.ts`
- **Never hand-write a TypeScript type that duplicates the schema's shape.** If a type needs to exist, it is inferred from Zod — no exceptions.

For relation fields that reference a user (e.g. `studentId`, `agencyId`), include them as plain string fields in the Zod schema. They point at a Better-Auth-owned `User` record; no further auth-table involvement is needed.

---

## Step 3 — STOP. Present the Schema for Approval.

After writing the Zod schema, stop completely. Present the schema to the human and wait for explicit approval before doing anything else.

```
## Schema ready for review — [EntityName]

[paste the full schema here]

Does this match the data model? Approve to continue, or tell me what to change.
```

Do not touch Prisma, do not run migrations, do not write a router, do not wire the web app. This gate is mandatory and is never skipped — not even when the schema looks obviously correct.

---

## Step 4 — Add the Prisma Model (only after approval)

With the approved schema in hand, add the corresponding Prisma model in `apps/api/prisma/schema.prisma`.

- The Prisma model must mirror the approved Zod schema exactly — same fields, same types, same constraints. Any divergence between Prisma and Zod is the project's main standing risk; flag it immediately if it occurs.
- Use PascalCase for the model name (e.g. `model Application`) — Prisma maps this to a snake_case table automatically.
- For any relation to a user, add the relation field (e.g. `studentId String`) and a `@relation` pointing at the Better-Auth-owned `User` model on this domain model only. Do not add anything to the `User` model itself.
- Do not add fields to support future phases. Respect the phase boundaries in `docs/08-roadmap.md`.

---

## Step 5 — Run the Prisma Migration

Run the migration using the project's standard workflow:

```bash
pnpm --filter=api db:migrate
```

- Use a descriptive migration name that identifies the entity (e.g. `add_application_table`).
- Do not run destructive resets (`prisma migrate reset`) unless the human explicitly approves.
- Report the migration result — success, warnings, or errors — before moving on.

---

## Step 6 — Expose the Entity via a tRPC Router

Create a tRPC router for the entity in `apps/api/src/routers/<entity-name>-router.ts`.

- Name the router using camelCase: `<entity>Router`
- Name procedures using camelCase verbs matching the operation: `<entity>.getById`, `<entity>.create`, etc.
- Use the shared Zod schema for all `.input()` and `.output()` validators — import from `packages/shared`, never redefine inline.
- Apply role and permission checks at the top of each procedure, before any database call, per `docs/03-user-roles.md`. Pay particular attention to the student data visibility rule: a student's private data is visible only to admins and to an agency the student has applied to.
- Throw `TRPCError` with the correct `code` for access violations (`FORBIDDEN`), missing records (`NOT_FOUND`), and bad input (`BAD_REQUEST`). Do not expose internal details to the client; log them server-side.
- Register the new router in the root tRPC app router.

---

## Step 7 — Wire Into the Web App

Wire the entity into `apps/web` only as far as the current task requires. Do not build UI, pages, or components that were not part of the task description.

- Import tRPC procedure types from the shared router — do not redeclare types on the web side.
- If the task involves a form, use the same Zod schema from `packages/shared` as the TanStack Form validator. Do not create a separate form schema.
- If no web wiring is needed for the current task, skip this step and say so explicitly.

---

## Step 8 — Report What Was Created

When the chain is complete, produce a brief completion report:

```
## Entity added — [EntityName]

- **Zod schema**: packages/shared/src/schemas/<file>.ts — [what was defined]
- **Prisma model**: apps/api/prisma/schema.prisma — [model name, key fields]
- **Migration**: [migration name] — [result]
- **tRPC router**: apps/api/src/routers/<file>.ts — [procedures added]
- **Web wiring**: [what was wired, or "none required for this task"]

### Needs human verification
- [Anything left to test, confirm, or decide]
```

---

## Guardrails

**One source of truth.** Types are always inferred from the Zod schema in `packages/shared`. No hand-written type ever duplicates a schema shape.

**The schema-approval gate in Step 3 is never skipped.** Not for small entities, not for obvious cases, not to save time.

**Never edit Better Auth-owned tables.** Reference `User` by relation only, from the domain model side. If modifying `User` seems necessary, stop and ask.

**Respect phase order.** Do not pull fields, procedures, or UI from a future phase just because the entity could support them. Build only what the current phase requires. Check `docs/08-roadmap.md` if unsure.

**Keep Prisma and Zod in sync.** If they diverge at any point — a field exists in one but not the other, types differ, a relation is modelled differently — flag it immediately rather than leaving a silent mismatch.
