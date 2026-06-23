# Scholarship Hunt — Monorepo

A scholarship discovery and application platform connecting students with scholarships through a self-sustaining loop: students get matched to scholarships → apply on-platform → succeed → become alumni → mentor the next cohort. Agencies post platform scholarships and blog content; an automated scraper brings in external opportunities; admins oversee agency approval and platform health.

---

## Golden Rules

1. Always read the relevant files in `/docs` before starting any task.
2. Never deviate from the official stack (see [docs/06-architecture.md](docs/06-architecture.md)).
3. All validation uses the shared Zod schemas in `packages/shared`.
4. Types are inferred from Zod — one source of truth, never duplicate type definitions.
5. Build strictly in the phase order defined in [docs/08-roadmap.md](docs/08-roadmap.md).
6. Student private data is visible only to admins and the specific agency a student has applied to.

---

## Documentation

| File | Contents |
| ---- | -------- |
| [docs/01-product-overview.md](docs/01-product-overview.md) | Full product description — roles, flows, and core rules |
| [docs/02-features.md](docs/02-features.md) | Feature list by role, tagged [MVP] or [Later] |
| [docs/03-user-roles.md](docs/03-user-roles.md) | Permissions matrix and explicit role rules |
| [docs/04-user-flows.md](docs/04-user-flows.md) | Five step-by-step user journeys |
| [docs/05-data-model.md](docs/05-data-model.md) | 14 entities with fields, relationships, and key constraints |
| [docs/06-architecture.md](docs/06-architecture.md) | Monorepo layout and end-to-end type-safety flow |
| [docs/07-conventions.md](docs/07-conventions.md) | Naming, folder structure, and coding standards |
| [docs/08-roadmap.md](docs/08-roadmap.md) | Eight build phases with "Done when" definitions |
| [docs/decisions/](docs/decisions/) | Architecture Decision Records (ADRs) |

---

## Commands

> Placeholder — to be filled once Phase 0 scaffolding is complete.

```text
pnpm install               # install all workspace dependencies
pnpm dev                   # start api + web in parallel (Turborepo)
pnpm build                 # build all apps
pnpm check                 # lint + format check (Biome)
pnpm --filter=api <cmd>    # run a command in apps/api
pnpm --filter=web <cmd>    # run a command in apps/web
```
