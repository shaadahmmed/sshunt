# Auth, Sessions & Access Control

## Overview

**better-auth handles all authentication and access control.** No custom JWT, no custom session logic, no custom password hashing.

The server exposes better-auth at `/api/auth/*`. The frontend uses the better-auth client SDK to call these endpoints.

---

## Plugins in Use

| Plugin               | Purpose                                                          |
| -------------------- | ---------------------------------------------------------------- |
| Organization         | Agency multi-tenancy — each agency is a better-auth Organization |
| RBAC                 | Role-based permissions via `createAccessControl`                 |
| Email verification   | Mandatory verify-before-access flow                              |
| Password reset       | Forgot/reset flow                                                |
| Social (Google)      | Google OAuth login                                               |

Config lives in `src/lib/auth.ts` and `src/lib/auth-options/`.

---

## Auth Flows

### 1. Email/Password Signup

Email verification is **mandatory**. Users cannot access any protected route until their email is verified.

```text
1. User submits signup form (name, email, password)
2. better-auth creates user record with email_verified = false
3. Verification email is sent (via better-auth → Nodemailer)
4. User clicks the link in the email
5. better-auth sets email_verified = true
6. User is now authenticated and redirected to onboarding
```

- **Before verification:** `/api/auth/sign-in` returns a session but `email_verified` is `false`. All protected routes must reject unverified users — enforced in `requireAuth` middleware.
- **Resend verification:** better-auth provides a resend endpoint — wire it up on the frontend if the user didn't receive the email.

### 2. Google OAuth Signup / Login

Google-authenticated users skip email verification (Google already verified the email).

```text
1. User clicks "Continue with Google"
2. better-auth redirects to Google consent screen
3. Google redirects back to /api/auth/callback/google
4. better-auth creates or updates user (email_verified = true automatically)
5. Session is created, user redirected to onboarding (new) or home (returning)
```

### 3. Login

```text
1. User submits email + password (or Google OAuth above)
2. better-auth validates credentials
3. Session cookie is set (httpOnly)
4. If email_verified = false → return 403, prompt to verify first
```

### 4. Password Reset

```text
1. User submits their email at "Forgot password"
2. better-auth sends a reset link (via Nodemailer)
3. User clicks link → submits new password
4. better-auth updates password, invalidates existing sessions
```

### 5. Logout

```text
1. Client calls /api/auth/sign-out
2. better-auth invalidates the session cookie
```

---

## Agency Moderator Invite Flow

Agency-admins create moderators by invitation only — no direct credential creation.

```text
1. agency-admin calls the better-auth org invitation endpoint
   POST /api/auth/organization/invite-member
   { email, role: 'moderator', organizationId }

2. better-auth sends an invitation email with an accept link

3. Invitee clicks the link:
   - If they have an account → they log in and are added to the org as a member
   - If they don't → they create an account (email pre-verified via invite token)
     and are added to the org as a member

4. The new member's org role is set to 'moderator' (custom role configured in the org plugin)
```

---

## Roles & Org Membership

Platform roles are a combination of the better-auth `user.role` field and the Organization member role.

| Platform Role      | `user.role` | Org membership               |
| ------------------ | ----------- | ---------------------------- |
| `user` (student)   | `user`      | None                         |
| `agency-admin`     | `user`      | Org `owner`                  |
| `agency-moderator` | `user`      | Org `member` (role: moderator)|
| `admin`            | `admin`     | None                         |

- A `user` with no org membership is a student.
- A `user` who is an org `owner` is the agency-admin of that org.
- A `user` who is an org `member` with role `moderator` is an agency-moderator.
- `admin` is a system-level role set directly on `user.role`.

---

## RBAC Permissions

Defined in `src/lib/rbac.ts` using better-auth's `createAccessControl`.

| Resource               | `user`         | `agency-moderator`       | `agency-admin`                                    | `admin`                |
| ---------------------- | -------------- | ------------------------ | ------------------------------------------------- | ---------------------- |
| `scholarship`          | read           | create · read · update   | create · read · update · delete · publish · close | all                    |
| `scholarshipApplication`| create · read | read · update (step)     | read · update (step) · request-document           | all                    |
| `agency`               | —              | read                     | read · update                                     | read · update · verify |
| `team`                 | —              | —                        | invite · remove                                   | all                    |
| `user`                 | —              | —                        | —                                                 | read · update · ban    |

> Moderator boundary note: agency-moderators can manage scholarship content and review applications but cannot delete scholarships, invite/remove members, or change agency settings. This boundary is finalized here and should be enforced in `src/lib/rbac.ts`.

---

## Session Handling

- Sessions are stored in the `session` table (managed by better-auth).
- The session is passed as an **httpOnly cookie** — the frontend does not touch it directly.
- `requireAuth` middleware validates the session on every protected request by calling `auth.api.getSession({ headers: req.headers })`.
- On success, it attaches `req.user` and `req.session` for use in controllers.
- Sessions expire per better-auth's default config (configurable in `src/lib/auth.ts`).

---

## Middleware Reference

### `requireAuth`

Validates session, attaches `req.user` and `req.session`. Rejects with `401` if no valid session. Rejects with `403` if `email_verified = false`.

```ts
import { requireAuth } from '@/middleware/auth.middleware'
import type { AuthenticatedRequest } from '@/middleware/auth.middleware'

router.use(requireAuth)
```

### `requirePermission`

Must be used **after** `requireAuth`. Checks the RBAC permission for the current user's role.

```ts
import { requirePermission } from '@/middleware/role.middleware'

router.post('/', requirePermission({ scholarship: ['create'] }), controller)
router.delete('/:id', requirePermission({ scholarship: ['delete'] }), controller)
```

### Combined usage pattern

```ts
// All routes in this router require auth
router.use(requireAuth)

// Individual routes add permission checks
router.get('/',    controller.list)                                             // auth only
router.post('/',   requirePermission({ scholarship: ['create'] }), controller.create)
router.put('/:id', requirePermission({ scholarship: ['update'] }), controller.update)
```

---

## Email Verification — Implementation Notes

- Set `emailAndPassword.requireEmailVerification: true` in the better-auth config.
- The verification email is sent via the `sendVerificationEmail` hook — wire it to the BullMQ `email` queue (do not send inline in the auth hook to avoid blocking).
- Same for `sendResetPassword` and org `sendInvitationEmail` — all go through the BullMQ `email` queue.

```ts
// src/lib/auth.ts (sketch — not final code)
export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await emailQueue.add('verify-email', { to: user.email, url })
    },
    sendResetPassword: async ({ user, url }) => {
      await emailQueue.add('reset-password', { to: user.email, url })
    },
  },
  socialProviders: {
    google: {
      clientId: env.OAUTH_CLIENT_ID,
      clientSecret: env.OAUTH_CLIENT_SECRET,
    },
  },
  plugins: [
    organization({
      sendInvitationEmail: async ({ invitation, inviter, organization }) => {
        await emailQueue.add('org-invite', { invitation, inviter, organization })
      },
    }),
    rbac({ ... }),
  ],
})
```

---

## Auth Schema Generation

better-auth generates its own DB schema (user, session, account, verification, organization, member, invitation tables). Regenerate whenever you add or update plugins:

```bash
pnpm auth:generate
# Outputs to src/db/auth-schema.ts
# Do not edit this file manually — it is overwritten on each run
```
