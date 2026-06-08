# Email Templates

React Email templates for all transactional emails. Templates live in `emails/` and are rendered server-side via `react-email`'s `render()` function.

---

## How Email Sending Works

```
Auth event / business logic
        │
        ▼
emailQueue.add(templateKey, { to, template, data })    ← BullMQ job
        │
        ▼
email.worker.ts (Phase 2)                              ← BullMQ worker
        │  imports template by key
        ▼
render(<TemplateComponent ...data />)                  ← react-email
        │  returns HTML string
        ▼
sendEmail(to, subject, html)                           ← Nodemailer
```

The worker (Phase 2) switches on the `template` field to import the right component and maps `data` to props.

---

## Color Palette

All templates use the frontend brand palette. Hex values come from `emails/theme.ts`.

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#059669` | CTA buttons, links |
| `primary-light` | `#34d399` | Badge borders, accents |
| `primary-dark` | `#047857` | Button hover (if JS available) |
| `secondary` | `#fbbf24` | Warning/urgency boxes |
| `secondary-light` | `#fef3c7` | Warning box background |
| `bg` | `#ffffff` | Card / navbar background |
| `bg-2` | `#f0f5f5` | Page background, card inner |
| `bg-accent` | `#d1fae5` | Emerald highlight bg |
| `fg` | `#0f1c1c` | Primary text |
| `fg-2` | `#3d5050` | Secondary text |
| `fg-3` | `#6b7c7c` | Muted text, footer |
| `border` | `#e2e8e8` | Card borders |
| `danger` | `#dc2626` | Error states |

---

## Available Templates

### `verification` — Email address verification

**File:** `emails/verification.email.tsx`
**Queued by:** `emailVerification.sendVerificationEmail` in `src/lib/auth-options/authentication.ts`

| Prop | Type | Description |
|---|---|---|
| `name` | `string` | User's display name |
| `verificationUrl` | `string` | One-time verification link from better-auth |
| `expiresInMinutes` | `number` | Link TTL (default: 15) |

---

### `reset-password` — Password reset

**File:** `emails/reset-password.email.tsx`
**Queued by:** `emailAndPassword.sendResetPassword` in `src/lib/auth-options/authentication.ts`

| Prop | Type | Description |
|---|---|---|
| `name` | `string` | User's display name |
| `resetUrl` | `string` | One-time reset link from better-auth |
| `expiresInMinutes` | `number` | Link TTL (default: 15) |

Includes an amber warning box reminding the user they didn't request this if it was unexpected.

---

### `welcome` — Post-verification welcome

**File:** `emails/welcome.email.tsx`
**Queued by:** Not yet wired — add to `databaseHooks.user.create.after` or `emailVerification` callback in Phase 2.

| Prop | Type | Description |
|---|---|---|
| `name` | `string` | User's display name |

Sent once after the user's email is confirmed. Highlights the three core features (discover, track, alumni chat).

---

### `org-invite` — Agency moderator invitation

**File:** `emails/org-invite.email.tsx`
**Queued by:** `organization.sendInvitationEmail` in `src/lib/auth-options/plugins.ts`

| Prop | Type | Description |
|---|---|---|
| `inviterName` | `string` | Name of the agency admin sending the invite |
| `organizationName` | `string` | Agency name |
| `role` | `string` | `'owner'` / `'member'` from better-auth org plugin |
| `inviteUrl` | `string` | Accept-invitation URL |

Role display: `owner` / `agency-admin` → "Agency Admin" (emerald badge); `member` / `agency-moderator` → "Agency Moderator" (muted badge). Invitation expiry is 48 hours.

---

## Shared Infrastructure

| File | Purpose |
|---|---|
| `emails/_components/EmailLayout.tsx` | Shared wrapper — Tailwind config, navbar, card container, social footer |
| `emails/theme.ts` | Tailwind config + color tokens + font scale utilities |
| `emails/font.tsx` | `<SSFonts />` — loads Inter from Google Fonts + gstatic fallback |
| `emails/icons.ts` | `getIcons()` — returns uxwing.com image URLs by name and category |

`_components/` is prefixed with `_` so the React Email dev server ignores it as a template.

---

## Previewing Templates

```bash
pnpm email    # starts dev server at http://localhost:3001
```

Each template exports `PreviewProps` (via `ComponentName.PreviewProps = { ... } satisfies Props`) so the dev server renders a realistic preview by default.

---

## Adding a New Template

1. Create `emails/<name>.email.tsx` — export a named component and a default export.
2. Add `PreviewProps` on the component for the dev server.
3. Add the queue job wherever the event fires (auth hook, service, etc.) using the same `{ to, template: '<name>', data: { ... } }` shape.
4. In the email worker (`src/jobs/email.worker.ts`, Phase 2), add a `case '<name>'` that imports the component and maps `data` to props.
5. Add a row to the table above.
