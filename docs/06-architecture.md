# Architecture

---

## Monorepo Layout

```text
apps/
├── api/          Express + tRPC — tRPC router, Prisma ORM, Better Auth
└── web/          TanStack Start — SSR frontend, tRPC client, Zod-powered forms
packages/
├── shared/       Zod schemas, inferred TypeScript types, shared domain logic
└── tsconfig/     Base TypeScript configs extended by apps and packages
biome.json        Single Biome config — linting + formatting for all workspaces
turbo.json        Turborepo task definitions
pnpm-workspace.yaml
```

---

## Stack

| Layer | Technology |
| --- | --- |
| Package manager | pnpm workspaces |
| Build orchestration | Turborepo |
| API server | Express running under tRPC |
| Frontend | TanStack Start |
| Shared validation | Zod (in `packages/shared`) |
| Database | PostgreSQL + Prisma |
| Auth | Better Auth |
| Linting + formatting | Biome (no ESLint, no Prettier) |

---

## End-to-End Type Safety

```
packages/shared
  └── Zod schemas (one per entity / operation)
        │
        ├── TypeScript types inferred via z.infer<>
        │     → consumed by both apps/api and apps/web
        │
        ├── tRPC procedure validators (apps/api)
        │     → .input() and .output() validated against Zod schemas at runtime
        │     → tRPC generates a typed client from these router definitions
        │
        └── Form validators (apps/web)
              → same Zod schema passed to TanStack Form validators
              → no separate "form type" is ever defined
```

**One source of truth for both shape and validation.** A new entity means a new Zod schema in `packages/shared` first — never a hand-written TypeScript interface that duplicates a schema.

---

## Persistence

Prisma is the ORM. The schema lives in `apps/api/prisma/schema.prisma`. Migrations are managed with `prisma migrate`. Prisma's generated client provides database-level type safety within the API layer.

---

## Auth

Better Auth handles identity (sign-up, log-in, session management) and maps cleanly to the three roles (`student`, `agency`, `admin`). It runs as middleware within the Express app. Alumni status is not a Better Auth role — it is derived from the presence of an `AlumniProfile` record.

---

## File Storage

Documents are stored on local disk during development. The upload path will be replaced with an S3-compatible provider before production without changing the application interface.

---

## Chat

Chat starts with **HTTP polling** for MVP — the client polls for new messages on a short interval. This may be upgraded to WebSockets in a later phase once the core product is stable.
