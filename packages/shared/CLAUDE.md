# packages/shared

Shared types and constants consumed by both `apps/api` and `apps/web`. This package has **no runtime dependencies** and emits no compiled output — both apps import directly from the TypeScript source.

---

## What lives here

| Export                 | Kind     | Description                              |
| ---------------------- | -------- | ---------------------------------------- |
| `ApiResponse<T>`       | type     | Standard single-item response shape      |
| `PaginatedResponse<T>` | type     | Standard paginated list response shape   |
| `UserRole`             | enum     | `user`, `agency-admin`, `agency-moderator`, `admin` |
| `ScholarshipStatus`    | enum     | `draft`, `published`, `closed`           |
| `ScholarshipType`      | enum     | `internal`, `external`                   |
| `ApplicationStatus`    | enum     | `pending`, `under_review`, `approved`, `rejected` |
| `AgencyStatus`         | enum     | `pending`, `approved`, `rejected`        |

---

## How to import

```ts
// In apps/api
import { UserRole, ApiResponse } from '@scholarship-hunt/shared'

// In apps/web
import { ScholarshipStatus, PaginatedResponse } from '@scholarship-hunt/shared'
```

The path alias is resolved via `pnpm workspaces` — no build step needed.

---

## Rules

- **Types and constants only.** No business logic, no functions, no runtime dependencies.
- **No `node` or browser APIs.** Code here runs in both environments.
- **No third-party imports.** This package must have zero dependencies.
- Export everything from `src/index.ts` — never import directly from sub-files in consuming apps.
- One file per concern in `src/types/` — e.g. `api.ts` for response types, `enums.ts` for enums.

---

## Adding something new

Before adding to this package, ask: **does both apps/api AND apps/web need this?**

- If only the API needs it → put it in `apps/api/src/types/`
- If only the web needs it → put it in `apps/web/src/lib/types.ts`
- If both need it → add it here

**Steps to add a new export:**

1. Add the type or constant to the relevant file in `src/types/`
2. Export it from `src/index.ts`
3. Import it in the consuming app using `@scholarship-hunt/shared`
