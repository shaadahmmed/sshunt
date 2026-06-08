# Auth, Sessions & Access Control

## Overview

**better-auth handles all authentication and access control.** No custom JWT, no custom session logic, no custom password hashing.

The server exposes better-auth at `/api/auth/*`. The frontend uses the better-auth client SDK to call these endpoints. Seven pages cover the full auth lifecycle.

---

## End-to-End Flows

### Email/Password Signup

```text
1. User fills signup form → authClient.signUp.email({ name, email, password, callbackURL })
2. better-auth creates user (email_verified = false)
3. Verification email queued via BullMQ email queue → Nodemailer
4. User redirected to /auth/verify-email
5. User clicks email link → /api/auth/verify-email?token=...
6. autoSignInAfterVerification: true → user signed in automatically
7. Redirected to callbackURL (/onboarding or /agency-onboarding)
```

- `autoSignIn: false` — signup does NOT sign the user in immediately; they must verify email first.
- `requireEmailVerification: true` — all protected routes reject unverified users.
- On user create hook: username auto-generated; empty `userProfiles` row inserted.

### Google OAuth Signup / Login

```text
1. User clicks "Continue with Google"
2. better-auth redirects to Google consent screen
3. Google redirects back to /api/auth/callback/google
4. better-auth creates or updates user (email_verified = true automatically)
5. Session created → redirect to onboarding (new) or home (returning)
```

### Login

```text
1. User fills email/username + password (or Google OAuth)
2. better-auth validates credentials
3. Session cookie set (httpOnly)
4. If email_verified = false → return 403, prompt to verify first
5. session.user.onboarding === true  → redirect /onboarding
   session.user.onboarding === false → redirect /home
   (agency members redirected by auth.tsx guard)
```

### Password Reset

```text
1. User submits email at /auth/forgot-password
2. better-auth sends reset link via email queue (token TTL: 15 min)
3. User clicks link → /auth/reset-password?token=<token>
4. User submits new password
5. revokeSessionsOnPasswordReset: true → all sessions invalidated
6. Auto-navigate to /auth/login after 2s
```

### Agency Moderator Invite

```text
1. agency-admin calls POST /api/auth/organization/invite-member { email, role: 'moderator', organizationId }
2. better-auth sends invitation email (via BullMQ email queue)
3. Invitee clicks link:
   - Has account → logs in, joined as org member (role: moderator)
   - No account → creates account (email pre-verified via invite token), joined as moderator
```

---

## API (Backend)

### Plugins in Use

| Plugin             | Purpose                                                          |
| ------------------ | ---------------------------------------------------------------- |
| Organization       | Agency multi-tenancy — each agency is a better-auth Organization |
| RBAC               | Role-based permissions via `createAccessControl`                 |
| Email verification | Mandatory verify-before-access flow                              |
| Password reset     | Forgot/reset flow                                                |
| Social (Google)    | Google OAuth login                                               |

Config lives in `src/lib/auth.ts` and `src/lib/auth-options/`.

### Roles & Org Membership

| Platform Role      | `user.role` | Org membership                |
| ------------------ | ----------- | ----------------------------- |
| `user` (student)   | `user`      | None                          |
| `agency-admin`     | `user`      | Org `owner`                   |
| `agency-moderator` | `user`      | Org `member` (role: moderator)|
| `admin`            | `admin`     | None                          |

### RBAC Permissions

Defined in `src/lib/rbac.ts` via `createAccessControl`.

| Resource                | `user`          | `agency-moderator`       | `agency-admin`                                    | `admin`                |
| ----------------------- | --------------- | ------------------------ | ------------------------------------------------- | ---------------------- |
| `scholarship`           | read            | create · read · update   | create · read · update · delete · publish · close | all                    |
| `scholarshipApplication`| create · read   | read · update (step)     | read · update (step) · request-document           | all                    |
| `agency`                | —               | read                     | read · update                                     | read · update · verify |
| `team`                  | —               | —                        | invite · remove                                   | all                    |
| `user`                  | —               | —                        | —                                                 | read · update · ban    |

### Session Handling

- Sessions stored in the `session` table (managed by better-auth).
- Session passed as **httpOnly cookie** — frontend does not touch it directly.
- `requireAuth` validates the session on every protected request via `auth.api.getSession({ headers: req.headers })`.
- On success, attaches `req.user` and `req.session`.

### Middleware Reference

#### `requireAuth`

Validates session, attaches `req.user` and `req.session`. Returns `401` if no valid session. Returns `403` if `email_verified = false`.

```ts
import { requireAuth } from '@/middleware/auth.middleware'

router.use(requireAuth)
```

#### `requirePermission`

Must be used **after** `requireAuth`. Checks RBAC permission for the current user's role.

```ts
import { requirePermission } from '@/middleware/role.middleware'

router.post('/', requirePermission({ scholarship: ['create'] }), controller)
router.delete('/:id', requirePermission({ scholarship: ['delete'] }), controller)
```

#### Combined pattern

```ts
router.use(requireAuth)
router.get('/',    controller.list)
router.post('/',   requirePermission({ scholarship: ['create'] }), controller.create)
router.put('/:id', requirePermission({ scholarship: ['update'] }), controller.update)
```

### Email Queue Integration

All auth emails go through BullMQ — never sent inline in auth hooks.

```ts
// src/lib/auth.ts (sketch)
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
    google: { clientId: env.OAUTH_CLIENT_ID, clientSecret: env.OAUTH_CLIENT_SECRET },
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

### Auth Schema Generation

```bash
pnpm auth:generate
# Outputs to src/db/auth-schema.ts — do not edit manually
```

Regenerate whenever you add or update plugins.

### Module Location

Config lives in `src/lib/auth.ts` and `src/lib/auth-options/`. No separate module folder — better-auth is the entire auth layer.

---

## Web (Frontend)

### Pages

| Page             | URL                      | Layout          | Component          |
| ---------------- | ------------------------ | --------------- | ------------------ |
| Sign in          | `/auth/login`            | Split-panel     | `LoginPage`        |
| Student sign up  | `/auth/signup`           | Split-panel     | `SignupPage`        |
| Agency sign up   | `/auth/agency-signup`    | Split-panel     | `AgencySignupPage`  |
| Verify email     | `/auth/verify-email`     | Centered card   | `VerifyEmailPage`   |
| Forgot password  | `/auth/forgot-password`  | Centered card   | `ForgotPasswordPage`|
| Reset password   | `/auth/reset-password`   | Centered card   | `ResetPasswordPage` |
| Social login     | `/auth/-social-login`    | *(component)*   | `SocialLogin`       |

`-social-login.tsx` uses the leading `-` TanStack Router convention — it is a reusable component, not a route page.

### Session Query (`src/queries/auth.ts`)

```ts
import { queryOptions } from "@tanstack/react-query"
import { authClient } from "#/lib/auth-client"

export const authKeys = {
  session: ["session"] as const,
}

export const authQueries = {
  session: () =>
    queryOptions({
      queryKey: authKeys.session,
      queryFn: () => authClient.getSession(),
      staleTime: 30_000,
    }),
}
```

Use in guards: `await context.queryClient.ensureQueryData(authQueries.session())`

Use in components (reactive): `const { data: session } = authClient.useSession()`

**Never call `authClient.useSession()` outside a component** — it is a React hook. Use `authClient.getSession()` in loaders and `beforeLoad`.

### Guard Logic

#### `routes/auth.tsx` — bounce authenticated users out

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) return
  if (isAgencyMember(session.user)) throw redirect({ to: "/agency/dashboard" })
  if (session.user.onboarding) throw redirect({ to: "/onboarding" })
  throw redirect({ to: "/home" })
}
```

#### `routes/_protected.tsx` — block unauthenticated + unverified users

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) throw redirect({ to: "/auth/login" })
  if (!session.user.emailVerified) throw redirect({ to: "/auth/verify-email" })
}
```

#### `routes/agency.tsx` — additionally check org membership

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) throw redirect({ to: "/auth/login" })
  const org = await context.queryClient.ensureQueryData(agencyQueries.membership())
  if (!org) throw redirect({ to: "/home" })
}
```

### Forms (TanStack Form + Zod)

```ts
// Sign-in
const loginSchema = z.object({
  identifier: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
})

// Sign-up
const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
})

// Forgot password
const forgotSchema = z.object({ email: z.string().email() })

// Reset password
const resetSchema = z
  .object({ newPassword: z.string().min(8), confirmPassword: z.string().min(8) })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
```

### Login — Email or Username

```ts
if (input.includes("@")) {
  authClient.signIn.email({ email: input, password })
} else {
  authClient.signIn.username({ username: input, password })
}
```

### Verify Email Page Behavior

- Shows the email address the link was sent to.
- **Resend** button calls `authClient.sendVerificationEmail({ email, callbackURL })`.
- 30-second client-side cooldown between resend attempts (stored in `sessionStorage` by timestamp).
- If landed on the page without a pending email context → show "Enter your email to resend" input.

### Page Layouts

#### Split-panel (Login / Signup / Agency Signup)

```text
┌──────────────────────┬───────────────────────────────┐
│  LEFT  42%           │  RIGHT  58%                    │
│  bg #060e0f          │  bg background (light/dark)    │
│  hidden on mobile    │  full-width on mobile          │
│  • Logo              │  • Mobile-only logo            │
│  • Headline          │  • Page heading + subtext      │
│  • Social proof list │  • Form card                   │
│  • Stats row         │  • Trust line / role switch    │
│  • Testimonial card  │  • Terms + Privacy links       │
└──────────────────────┴───────────────────────────────┘
```

Left panel decorations: two blurred radial gradients (emerald top-left, blue/indigo bottom-right), dot grid overlay.

#### Centered card (Verify Email / Forgot Password / Reset Password)

```text
┌────────────────────────────────────────────┐
│  centered, max-w-sm, full-height flex       │
│    Logo (GraduationCap + "Scholarship Hunt")│
│    ┌───────────────────────────────────┐    │
│    │  icon + heading + subtext         │    │
│    │  form / status content            │    │
│    │  CTA button                       │    │
│    │  secondary link                   │    │
│    └───────────────────────────────────┘    │
└────────────────────────────────────────────┘
```

### Error States

| Scenario                     | Page             | UI                                                |
| ---------------------------- | ---------------- | ------------------------------------------------- |
| Wrong email/password         | Login            | Inline field error or banner                      |
| Email already registered     | Signup           | Inline email field error                          |
| Unverified email on sign-in  | Login            | Banner: "Verify your email first" + resend link   |
| Missing `?token` on reset    | Reset password   | `errorComponent`: invalid link card + CTA         |
| Expired reset token          | Reset password   | Error toast + "Request a new link" state          |
| Passwords don't match        | Reset password   | Inline `confirmPassword` error                    |
| Generic better-auth error    | All              | Toast with `error.message` or "Something went wrong" |

### Animation Plan (Motion)

#### Split-panel — staggered entrance

```tsx
// Left panel slides in from left
<motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}>

// Headline
<motion.h2 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} />

// Social proof list — items stagger
{items.map((item, i) => (
  <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.3 + i * 0.07 }} />
))}

// Right panel slides in from right
<motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}>

// Form card lifts up
<motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.15, duration: 0.45 }}>
```

#### Form validation shake

```tsx
const controls = useAnimationControls()

async function onSubmitError() {
  await controls.start({ x: [0, -8, 8, -6, 6, -3, 3, 0], transition: { duration: 0.45 } })
}

<motion.div animate={controls}>{/* form card */}</motion.div>
```

#### Submit button — label ↔ spinner swap

```tsx
<AnimatePresence mode="wait">
  {isSubmitting ? (
    <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <Spinner className="size-4" /> Signing in…
    </motion.span>
  ) : (
    <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      Sign in <ArrowRight className="size-4" />
    </motion.span>
  )}
</AnimatePresence>
```

#### Centered card — spring overshoot entrance

```tsx
<motion.div initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
  transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}>
```

#### Forgot/reset — state swap (form ↔ sent/success)

```tsx
<AnimatePresence mode="wait">
  {sent ? (
    <motion.div key="success" initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -12 }}>
    </motion.div>
  ) : (
    <motion.div key="form" initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -12 }}>
    </motion.div>
  )}
</AnimatePresence>
```

#### Success icon bounce

```tsx
<motion.div initial={{ scale: 0, rotate: -15 }} animate={{ scale: 1, rotate: 0 }}
  transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.15 }}
  className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
  <Mail className="size-7 text-emerald-400" />
</motion.div>
```

---

## Backend Contract Reference

| What                          | Where / Value                              | Notes                                      |
| ----------------------------- | ------------------------------------------ | ------------------------------------------ |
| All auth endpoints            | `/api/auth/*`                              | Handled entirely by better-auth            |
| Email verification auto-sign-in | `autoSignInAfterVerification: true`      | User signed in when they click the link    |
| Sign-up auto-sign-in          | `autoSignIn: false`                        | Must verify email first                    |
| Reset token TTL               | `resetPasswordTokenExpiresIn: 900`         | 15 minutes                                 |
| Verification token TTL        | `expiresIn: 900`                           | 15 minutes                                 |
| Password min length           | `minPasswordLength: 8`                     | Enforced server-side; mirror in Zod        |
| Session revocation            | `revokeSessionsOnPasswordReset: true`      | All sessions killed on password reset      |
| On user create hook           | `hooks.ts`                                 | Auto-generates username; creates empty `userProfiles` row |
