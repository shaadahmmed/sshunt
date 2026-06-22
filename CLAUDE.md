# Scholarship Hunt — Monorepo

A scholarship discovery and application platform. Agencies post scholarships and blogs; students discover, match, and apply. External scholarships are scraped automatically. Alumni consult students via real-time chat.

- Backend lives in `apps/api/` — see [`apps/api/CLAUDE.md`](./apps/api/CLAUDE.md)
- Frontend lives in `apps/web/` — see [`apps/web/CLAUDE.md`](./apps/web/CLAUDE.md)
- Shared types and enums live in `packages/shared/` — see [`packages/shared/CLAUDE.md`](./packages/shared/CLAUDE.md)

---

## Monorepo Structure

```text
apps/
├── api/          Express v5 backend — REST API, Socket.io, BullMQ jobs
└── web/          TanStack Start frontend — deployed to Cloudflare Workers
packages/
├── shared/       Shared types and enums consumed by both apps
└── tsconfig/     Shared TypeScript base configs (base → node, bundler)
```

---

## Workspace Commands

```text
# Install all dependencies (run from root)
pnpm install

# Run everything in dev mode (api + web in parallel via Turborepo)
pnpm dev

# Build all apps
pnpm build

# Lint + format check across the entire monorepo
pnpm check

# Run a command in a specific app
pnpm --filter=api <command>
pnpm --filter=web <command>

# Run a command in packages/shared
pnpm --filter=@scholarship-hunt/shared <command>
```

---

## Development Setup (from scratch)

```text
1. pnpm install                  # install all workspace dependencies
2. cp apps/api/.env.example apps/api/.env     # fill in your secrets
3. cp apps/web/.env.example apps/web/.env     # fill in your secrets
4. pnpm --filter=api docker:up   # start Postgres + Redis via Docker Compose
5. pnpm --filter=api db:migrate  # apply Drizzle migrations
6. pnpm dev                      # start api (port 3000) + web (port 4000)
```

Or use the one-command shortcut from `apps/api/`:

```text
pnpm dev:setup   # pull → install → docker:up → db:migrate → dev
```

---

## Turborepo

Tasks are defined in `turbo.json`. Key tasks:

| Task    | Runs in               | Cache key includes                                  |
| ------- | --------------------- | --------------------------------------------------- |
| `build` | api, web              | source files + `NODE_ENV`, `VITE_*` env vars        |
| `dev`   | api, web (persistent) | not cached                                          |
| `check` | all packages          | source files                                        |
| `test`  | api, web              | source files                                        |

`packages/tsconfig` and `packages/shared` must build before apps — handled automatically via `dependsOn: ["^build"]`.

---

## Biome

Single config at root `biome.json`. Rules apply to all workspaces.

- **Formatter:** tabs, double quotes, trailing commas
- **Linter:** recommended rules + `noExplicitAny`, `useConsistentImports`
- Run `pnpm check` before committing — CI will fail if Biome is not clean

Never install Prettier or ESLint. Biome replaces both.

---

## Docker

Two Dockerfiles — one per app. Both use multi-stage builds with a non-root `nodejs` user in the final stage.

| File                   | Image built           |
| ---------------------- | --------------------- |
| `apps/api/Dockerfile`  | Express API           |
| `apps/web/Dockerfile`  | TanStack Start web    |

`compose.run.yml` at root runs Postgres + Redis for local development. It is not used in production.

---

## CI / CD

Three GitHub Actions workflows in `.github/workflows/`:

**`ci.yml`** — runs on every push and PR to `main`:
1. Biome lint + format check
2. TypeScript build
3. Vitest tests
4. `pnpm audit` (security — non-blocking)
5. Trivy filesystem vulnerability scan

**`deploy.yml`** — runs on push to `main` after CI passes:
1. `migrate` job — runs `pnpm --filter=api db:migrate` against production DB
2. `deploy-frontend` job — deploys web to Cloudflare Workers (`needs: migrate`)

**`scraper.yml`** — runs daily at 00:00 UTC (also manually via `workflow_dispatch`):
1. POSTs to `/api/scraper/run` to enqueue active scraper sources into BullMQ

Dependabot runs weekly (Monday) to update npm packages and GitHub Actions versions.

---

## Skills

Use these skills proactively — don't wait for the user to ask.

### Session management (JSM)

Run these at session boundaries — every time, no exceptions.

| When                                              | Skill               |
| ------------------------------------------------- | ------------------- |
| Start of any session that continues previous work | `/remember restore` |
| End of any session where real work happened       | `/remember save`    |

### Always

| When                                                                   | Skill                |
| ---------------------------------------------------------------------- | -------------------- |
| Before any feature that touches multiple systems or is hard to reverse | `/architect`         |
| After completing a feature — plan vs. implementation check             | `/review`            |
| Same problem persists after one corrective prompt                      | `/recover`           |
| Reviewing a diff or before marking work done                           | `/code-review`       |
| Touching auth routes, permissions, or env vars                         | `/security-review`   |
| After implementing a feature (cleanup pass)                            | `/simplify`          |

### Web app (`apps/web/`)

| When                                            | Skill                  |
| ----------------------------------------------- | ---------------------- |
| Adding or modifying routes                      | `/tanstack-router`     |
| Adding data fetching or query files             | `/tanstack-query`      |
| Building a form                                 | `/tanstack-form`       |
| Managing client-side state                      | `/tanstack-store`      |
| Working on SSR or server functions              | `/tanstack-start`      |
| Building a new page or component UI             | `/frontend-design`     |
| After building any new page or component        | `/imprint`             |
| Adding animations or transitions                | `/motion-framer`       |
| Working on auth flows (login, signup, session)  | `/better-auth-best-practices` |

### API (`apps/api/`)

| When                                            | Skill                         |
| ----------------------------------------------- | ----------------------------- |
| Configuring or extending better-auth            | `/better-auth-best-practices`    |
| Adding a new auth provider or plugin            | `/auth-skills:create-auth-skill` |
| Working on file uploads or media storage        | `/cloudinary-docs`               |

---

## Git Conventions

- **Never** add a `Co-Authored-By` trailer to commits. Subject line (and body if needed) only.
- **Never** run `git add`, `git commit`, or `git push` automatically after making edits. Stage and commit only when the user explicitly asks.
- Branch names: `feat/<name>`, `fix/<name>`, `chore/<name>`
- Commit format: `type: short description` — e.g. `feat: add scholarship scraper`, `fix: handle missing session`, `chore: bump pnpm`

---

## Versioning

Follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`

Both apps start at `0.0.1` and stay `0.x.x` until production-ready.

| Bump    | When                                                                 |
| ------- | -------------------------------------------------------------------- |
| `PATCH` | Bug fixes, refactors, config changes — no new behavior               |
| `MINOR` | New features, new endpoints, new pages — backwards compatible        |
| `MAJOR` | Breaking API changes, auth overhaul, schema migrations requiring data migration |

**Rules:**

- Bump `package.json` version automatically — never ask the user what version to use.
- Bump as part of the same commit as the change, not a separate commit.
- When completing a phase, always bump `MINOR` (e.g., `0.1.0` after Phase 1).
- Within a phase, bump `PATCH` for each incremental fix.
