# Conventions

---

## Naming

| Thing | Convention | Example |
| --- | --- | --- |
| Files (TS / TSX) | kebab-case | `scholarship-router.ts`, `apply-form.tsx` |
| Variables / functions | camelCase | `scholarshipId`, `getStudentProfile` |
| Zod schemas | PascalCase + `Schema` suffix | `ApplicationSchema`, `UserSchema` |
| Inferred types | PascalCase (same name, no suffix) | `type Application = z.infer<typeof ApplicationSchema>` |
| tRPC routers | camelCase noun | `scholarshipRouter`, `applicationRouter` |
| tRPC procedures | camelCase verb | `scholarship.getById`, `application.submit` |
| Prisma models | PascalCase (model name) → snake_case (DB table) | `model Application` → `applications` table |
| Enum values | snake_case | `under_review`, `paper_processing` |

---

## Folder Structure

### `packages/shared/`

```text
src/
├── schemas/    One Zod schema file per entity (e.g. application.ts, user.ts)
├── types/      Re-exports of inferred types — never hand-written types
└── index.ts    Barrel export for all schemas and types
```

### `apps/api/`

```text
src/
├── routers/       tRPC routers, one file per domain
├── middleware/    Express middleware (auth guards, error handling, etc.)
├── services/      Business logic called by routers
├── lib/           Shared utilities (db client, auth config, storage)
└── index.ts       App entry point
prisma/
├── schema.prisma
└── migrations/
```

### `apps/web/`

```text
src/
├── routes/        TanStack Start file-based routes
├── components/    Shared UI components
├── features/      Feature-scoped components and logic
├── lib/           tRPC client setup, auth client, utilities
└── styles/
```

---

## Zod-First Validation

1. **Define the schema** in `packages/shared/src/schemas/<entity>.ts`.
2. **Infer the type**: `export type Foo = z.infer<typeof FooSchema>`.
3. **Use in tRPC**: pass the schema as `.input()` or `.output()` on a procedure.
4. **Use in forms**: pass the same schema to TanStack Form's validator.
5. **Never hand-write a TypeScript type** that duplicates a schema's shape.

A new entity may not be used anywhere until its Zod schema exists in `packages/shared`.

---

## Error Handling in tRPC

- Throw `TRPCError` with the appropriate `code` (`NOT_FOUND`, `FORBIDDEN`, `BAD_REQUEST`, etc.).
- Do not expose internal error details to the client; log them server-side.
- Validation errors are surfaced automatically by tRPC from Zod — no manual handling needed.
- Authorization checks run at the top of a procedure, before any database call.

---

## Biome

- Single `biome.json` at the repo root applies to all workspaces.
- Tabs for indentation, double quotes, trailing commas.
- Run `pnpm check` before every commit. CI fails if Biome reports errors.
- **Never install ESLint or Prettier.** Biome replaces both.

---

## Commit Messages

Follows [Conventional Commits](https://www.conventionalcommits.org/):

```
type: short description

Optional body explaining the why.
```

| Type | When |
| --- | --- |
| `feat` | New feature |
| `fix` | Bug fix |
| `chore` | Config, deps, tooling |
| `docs` | Documentation only |
| `refactor` | Code change that is neither a fix nor a feature |
| `test` | Adding or updating tests |

Examples:
- `feat: add scholarship apply endpoint`
- `fix: gate apply by eligibility check`
- `chore: bump prisma to 5.x`
- `docs: add data model entity for ManualTrack`
