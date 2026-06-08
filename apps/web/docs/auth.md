# Auth

Seven files handle the complete authentication lifecycle.

| Page | URL | Layout | Component name |
| ---- | --- | ------- | -------------- |
| Sign in | `/auth/login` | Split-panel | `LoginPage` |
| Student sign up | `/auth/signup` | Split-panel | `SignupPage` |
| Agency sign up | `/auth/agency-signup` | Split-panel | `AgencySignupPage` |
| Verify email | `/auth/verify-email` | Centered card | `VerifyEmailPage` |
| Forgot password | `/auth/forgot-password` | Centered card | `ForgotPasswordPage` |
| Reset password | `/auth/reset-password` | Centered card | `ResetPasswordPage` |
| Social login | `/auth/-social-login` | *(component only, no page)* | `SocialLogin` |

`-social-login.tsx` uses the leading `-` TanStack Router convention — it is a reusable component, not a route page.

---

## Session Query

The session is cached via TanStack Query so `beforeLoad` guards across all routes hit the cache rather than a new network request on every navigation.

```ts
// src/queries/auth.ts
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

Use in guards:

```ts
// beforeLoad (in _protected.tsx, agency.tsx, auth.tsx)
const result = await context.queryClient.ensureQueryData(authQueries.session())
const session = result?.data
```

Use in components (reactive):

```ts
const { data: session } = authClient.useSession()
const user = session?.user
```

**Never call `authClient.useSession()` outside a component** — it is a React hook. Use `authClient.getSession()` (or `ensureQueryData`) in loaders and `beforeLoad`.

---

## Guard Logic

### `routes/auth.tsx` — bounce authenticated users out

Runs `beforeLoad` on every `/auth/*` sub-route. If a valid session exists, redirect away:

- Agency member → `/agency/dashboard`
- Student with onboarding pending → `/onboarding`
- Student onboarding complete → `/home`

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) return  // not signed in — let them through
  if (isAgencyMember(session.user)) throw redirect({ to: "/agency/dashboard" })
  if (session.user.onboarding) throw redirect({ to: "/onboarding" })
  throw redirect({ to: "/home" })
}
```

### `routes/_protected.tsx` — block unauthenticated + unverified users

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) throw redirect({ to: "/auth/login" })
  if (!session.user.emailVerified) throw redirect({ to: "/auth/verify-email" })
}
```

### `routes/agency.tsx` — additionally check org membership

```ts
beforeLoad: async ({ context }) => {
  const result = await context.queryClient.ensureQueryData(authQueries.session())
  const session = result?.data
  if (!session) throw redirect({ to: "/auth/login" })
  const org = await context.queryClient.ensureQueryData(agencyQueries.membership())
  if (!org) throw redirect({ to: "/home" })
}
```

---

## Auth Flows

### Sign up — Student

```
User fills: name, email, password (min 8 chars)
  ↓
authClient.signUp.email({
  name,
  email,
  password,
  callbackURL: "/onboarding",   ← better-auth uses this after email verification
})
  ↓ success
Redirect to /auth/verify-email
  (pass email via URL-safe token or searchParam so the page can show "Check <email>")
```

Backend behaviour:

- `autoSignIn: false` — signing up does NOT sign the user in immediately
- Email verification token is sent via the email queue (expires 15 min)
- On user create hook: username auto-generated; empty `userProfiles` row inserted

### Sign up — Agency

Identical to student signup except:

```ts
authClient.signUp.email({
  name,
  email,
  password,
  callbackURL: "/agency-onboarding",   ← different callback
})
```

No Google OAuth option on this page. Agency accounts are email-only.

### Email Verification

```
User clicks link in email
  → better-auth verifies the token (/api/auth/verify-email?token=...)
  → autoSignInAfterVerification: true → user is signed in automatically
  → redirected to callbackURL (/onboarding or /agency-onboarding)
```

The verify-email page (`/auth/verify-email`) is shown while the user is waiting. It:

- Shows the email address the link was sent to
- Offers a **Resend** button (calls `authClient.sendVerificationEmail({ email, callbackURL })`)
- Enforces a 30-second client-side cooldown between resend attempts (stored in `sessionStorage` by timestamp — survives page refresh, clears on tab close)

If the user lands on `/auth/verify-email` without a pending email context (e.g. direct URL), show a generic "Enter your email to resend" input instead.

### Sign in

```
User fills: email or username, password
  ↓
// detect input type
if (input.includes("@")) {
  authClient.signIn.email({ email: input, password })
} else {
  authClient.signIn.username({ username: input, password })
}
  ↓ success
session.user.onboarding === true  → redirect /onboarding
session.user.onboarding === false → redirect /home
  (agency members are redirected by the auth.tsx guard, not here)
```

Google OAuth is available on the login page via `<SocialLogin />`:

```ts
authClient.signIn.social({ provider: "google", callbackURL: "/home" })
```

After Google OAuth, the user is signed in and `emailVerified` is set to `true` automatically by better-auth. The onboarding check still applies.

### Forgot Password

```
User enters email
  ↓
authClient.requestPasswordReset({
  email,
  redirectTo: env.VITE_APP_CLIENT_URL + "/auth/reset-password",
})
  ↓ success (always — don't reveal if email exists)
Page switches to "Check your inbox" state (no navigation, AnimatePresence swap)
```

The reset link is sent via the email queue. Token expires in **15 minutes**.

### Reset Password

```
User arrives at /auth/reset-password?token=<token>
  ↓
validateSearch: z.object({ token: z.string().min(1) })
  (missing token → errorComponent with "Request a new link" CTA)
  ↓
User fills: new password, confirm password
  client-side: passwords must match (Zod refine)
  ↓
authClient.resetPassword({ newPassword, token })
  ↓ success
revokeSessionsOnPasswordReset: true → all existing sessions invalidated
Page shows success state → auto-navigate to /auth/login after 2s
```

If the token is expired or invalid, better-auth returns an error. The page must catch this and show an "Invalid or expired link" state with a "Request a new link" CTA to `/auth/forgot-password`.

### Sign out

```ts
await authClient.signOut()
// then navigate to /
```

Sign out is triggered from the user avatar menu (in sidebar/topnav), not from a dedicated route.

---

## Forms

All forms use **TanStack Form** + **Zod**. No `useState` for field values.

### Sign-in schema

```ts
const loginSchema = z.object({
  identifier: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
})
```

### Sign-up schema

```ts
const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})
```

### Forgot password schema

```ts
const forgotSchema = z.object({
  email: z.string().email("Enter a valid email"),
})
```

### Reset password schema

```ts
const resetSchema = z
  .object({
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
```

---

## Page Layouts

### Split-panel  (Login / Signup / Agency Signup)

```text
┌──────────────────────┬───────────────────────────────┐
│  LEFT  42%           │  RIGHT  58%                    │
│  bg #060e0f          │  bg background (light/dark)    │
│  hidden on mobile    │  full-width on mobile          │
│                      │                                │
│  • Logo              │  • Mobile-only logo            │
│  • Headline          │  • Page heading + subtext      │
│  • Social proof list │  • Form card                   │
│  • Stats row         │  • Trust line / role switch    │
│  • Testimonial card  │  • Terms + Privacy links       │
└──────────────────────┴───────────────────────────────┘
```

Left panel decorations:

- Two blurred radial gradients — emerald top-left, blue/indigo bottom-right (`blur-[90px]`, `opacity-30`)
- Dot grid overlay — `backgroundImage: radial-gradient(circle, ...)` at 28px spacing, `opacity-[0.055]`

Content per page:

| Page | Left headline | Social proof list | Stats |
| ---- | ------------- | ----------------- | ----- |
| Login | "Find scholarships you qualify for." | 3 benefit bullets | Scholarships · Students · Verified |
| Signup | "4 steps to your dream scholarship." | 4-step numbered flow | Scholarships · Students · Countries |
| Agency signup | "Connect students to your scholarships." | 3 agency perks | Agencies · Scholarships · Countries |

### Centered card  (Verify Email / Forgot Password / Reset Password)

```text
┌────────────────────────────────────────────┐
│  centered, max-w-sm, full-height flex       │
│                                             │
│    Logo (GraduationCap + "Scholarship Hunt")│
│                                             │
│    ┌───────────────────────────────────┐    │
│    │  icon + heading + subtext         │    │
│    │  form / status content            │    │
│    │  CTA button                       │    │
│    │  secondary link                   │    │
│    └───────────────────────────────────┘    │
└────────────────────────────────────────────┘
```

---

## Error States

Every auth page must handle and display these error conditions:

| Scenario | Page | UI |
| -------- | ---- | -- |
| Wrong email/password | Login | Inline field error or banner below form |
| Email already registered | Signup | Inline email field error |
| Unverified email on sign-in | Login | Banner: "Verify your email first" + resend link |
| Missing `?token` on reset | Reset password | `errorComponent`: "Invalid link" card + CTA to forgot-password |
| Expired reset token | Reset password | Error toast + show "Request a new link" state |
| Passwords don't match | Reset password | Inline `confirmPassword` error |
| better-auth generic error | All | Toast with `error.message` fallback: "Something went wrong" |

---

## Animation Plan (Motion)

### Split-panel pages

**Left panel — staggered entrance:**

```tsx
import { motion } from "motion/react"

// Whole panel slides in from left
<motion.div
  initial={{ opacity: 0, x: -40 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
>

// Logo
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} />

// Headline
<motion.h2 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} />

// Social proof list — items stagger
{items.map((item, i) => (
  <motion.li
    key={i}
    initial={{ opacity: 0, x: -12 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: 0.3 + i * 0.07 }}
  />
))}

// Stats row
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} />

// Testimonial card
<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} />
```

**Right panel — card + fields:**

```tsx
// Panel slides in from right
<motion.div
  initial={{ opacity: 0, x: 40 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
>

// Form card lifts up
<motion.div
  initial={{ opacity: 0, y: 24 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.15, duration: 0.45 }}
>

// Fields stagger within the card
{fields.map((_, i) => (
  <motion.div
    key={i}
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.25 + i * 0.06 }}
  />
))}
```

**Form validation shake:**

```tsx
const controls = useAnimationControls()

async function onSubmitError() {
  await controls.start({
    x: [0, -8, 8, -6, 6, -3, 3, 0],
    transition: { duration: 0.45 },
  })
}

<motion.div animate={controls}>
  {/* form card */}
</motion.div>
```

**Submit button — label ↔ spinner swap:**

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

### Centered card pages

**Card entrance — spring overshoot:**

```tsx
<motion.div
  initial={{ opacity: 0, y: 28, scale: 0.97 }}
  animate={{ opacity: 1, y: 0, scale: 1 }}
  transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
>
  {/* card */}
</motion.div>
```

**State swap (forgot-password: form → sent; reset: form → success):**

```tsx
<AnimatePresence mode="wait">
  {sent ? (
    <motion.div
      key="success"
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -12 }}
      transition={{ duration: 0.3 }}
    >
      {/* success state */}
    </motion.div>
  ) : (
    <motion.div
      key="form"
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: -12 }}
      transition={{ duration: 0.3 }}
    >
      {/* form state */}
    </motion.div>
  )}
</AnimatePresence>
```

**Success icon bounce (verify-email, reset-done):**

```tsx
<motion.div
  initial={{ scale: 0, rotate: -15 }}
  animate={{ scale: 1, rotate: 0 }}
  transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.15 }}
  className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-emerald-500/10"
>
  <Mail className="size-7 text-emerald-400" />
</motion.div>
```

---

## Component Map

| Component | File | Renders on |
| --------- | ---- | ---------- |
| `<SocialLogin />` | `routes/auth/-social-login.tsx` | Login, Signup |
| Reusable field wrappers | `src/components/form/` | All form pages |
| `<Spinner />` | `src/components/ui/spinner.tsx` | Signup, Login submit |

`<SocialLogin />` calls `authClient.signIn.social({ provider: "google", callbackURL })`. It is a component, not a route — the leading `-` prevents TanStack Router from treating it as a page.

---

## Backend Contract Reference

| What | Where | Notes |
| ---- | ----- | ----- |
| All auth endpoints | `/api/auth/*` | Handled entirely by better-auth |
| Email verification auto-sign-in | `autoSignInAfterVerification: true` | User signed in on link click |
| Sign-up auto-sign-in | `autoSignIn: false` | Must verify email first |
| Reset token TTL | `resetPasswordTokenExpiresIn: 900` | 15 minutes |
| Verification token TTL | `expiresIn: 900` | 15 minutes |
| Password min length | `minPasswordLength: 8` | Enforced server-side; mirror in Zod |
| Session revocation | `revokeSessionsOnPasswordReset: true` | All sessions killed on reset |
| On user create | `hooks.ts` | Auto-generates username; creates empty `userProfiles` row |
