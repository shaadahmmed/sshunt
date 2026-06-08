# Auth API

Managed entirely by **better-auth**. Routes are served at `/api/auth/*` via `toNodeHandler(auth)` in `app.ts`. Do not add custom handlers under this prefix.

Sessions are managed via an `httpOnly` cookie set on sign-in. All protected routes on this backend read this cookie automatically.

> Full flow documentation: [`docs/auth.md`](../auth.md)

---

## `POST /api/auth/sign-up/email`

Register a new account with email and password. A verification email is sent automatically.

**Auth:** Public

### Request Body

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

### Response `200`

```json
{
  "user": { "id": "clz...", "name": "John Doe", "email": "john@example.com", "emailVerified": false },
  "session": null
}
```

Session is `null` until email is verified (`requireEmailVerification: true`).

### Errors

| Status | Reason                                         |
| ------ | ---------------------------------------------- |
| `400`  | Validation failure or email already registered |

---

## `POST /api/auth/sign-in/email`

Sign in with email and password. Sets an `httpOnly` session cookie on success.

**Auth:** Public

### Request Body

```json
{ "email": "john@example.com", "password": "SecurePass123!" }
```

### Response `200`

Sets session cookie. Returns user and session objects.

### Errors

| Status | Reason              |
| ------ | ------------------- |
| `400`  | Invalid credentials |
| `403`  | Email not verified  |

---

## `POST /api/auth/sign-out`

Invalidate the current session and clear the session cookie.

**Auth:** `requireAuth`

### Response `200`

Session cleared.

---

## `GET /api/auth/get-session`

Return the current session and user.

**Auth:** Public (returns `null` if not signed in)

### Response `200`

```json
{
  "user": {
    "id": "clz...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "emailVerified": true,
    "onboarding": true,
    "currentStep": 0
  },
  "session": { "id": "clz...", "expiresAt": "2026-01-01T00:00:00Z" }
}
```

---

## `POST /api/auth/send-verification-email`

Re-send the email verification link.

**Auth:** Public

### Request Body

```json
{ "email": "john@example.com" }
```

### Response `200`

Verification email queued.

---

## `POST /api/auth/verify-email`

Verify email address using the token from the verification email.

**Auth:** Public

### Request Body

```json
{ "token": "<token from email link>" }
```

### Response `200`

Email verified, session cookie set.

### Errors

| Status | Reason                   |
| ------ | ------------------------ |
| `400`  | Invalid or expired token |

---

## `POST /api/auth/forget-password`

Request a password reset link.

**Auth:** Public

### Request Body

```json
{ "email": "john@example.com" }
```

### Response `200`

Reset email queued. No error if the email doesn't exist (prevents enumeration).

---

## `POST /api/auth/reset-password`

Set a new password using the reset token. Invalidates all existing sessions.

**Auth:** Public

### Request Body

```json
{ "token": "<token from email link>", "newPassword": "NewSecurePass456!" }
```

### Response `200`

Password updated.

### Errors

| Status | Reason                   |
| ------ | ------------------------ |
| `400`  | Invalid or expired token |

---

## `GET /api/auth/sign-in/google`

Initiate Google OAuth flow. Redirects to the Google consent screen.

**Auth:** Public

---

## `GET /api/auth/callback/google`

OAuth callback — handled by better-auth. Creates or updates the user, sets session cookie, redirects to frontend.

**Auth:** Public

---

## `POST /api/auth/organization/accept-invitation`

Accept a pending moderator invitation. Adds the authenticated user as `agency-moderator` in the agency org.

> Invitations are **sent** via `POST /api/team/invite` (custom endpoint), not through better-auth directly.

**Auth:** `requireAuth`

### Request Body

```json
{ "invitationId": "<uuid from invite email link>" }
```

### Response `200`

User added to org as `agency-moderator`.

### Errors

| Status | Reason                             |
| ------ | ---------------------------------- |
| `400`  | Invitation expired or already used |
| `404`  | Invitation not found               |
