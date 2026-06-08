# Architecture Overview

## What This System Is

Scholarship Hunt is a scholarship discovery and application platform with two primary actors: **Agencies** (who post scholarships and manage applications) and **Students/Users** (who discover, match, and apply). External scholarships from third-party websites are scraped automatically. Accepted students become **Alumni** who can consult other students via real-time chat.

---

## System Boundaries

```text
┌─────────────────────────────────────────────────────────────────┐
│                          Clients                                │
│         (React frontend — TanStack Router + Start)              │
└───────────────┬─────────────────────────────┬───────────────────┘
                │ HTTP REST                   │ WebSocket
                ▼                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Express v5 Backend                         │
│                                                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────┐    │
│  │ REST Routes │  │  Socket.io   │  │  better-auth handler │    │
│  │ /api/*      │  │  namespaces  │  │  /api/auth/*         │    │
│  └──────┬──────┘  └──────┬───────┘  └──────────────────────┘    │
│         │                │                                      │
│         ▼                ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Feature Services (business logic)           │   │
│  └──────────────────────────────────────────────────────────┘   │
│         │                │                │                     │
│         ▼                ▼                ▼                     │
│  ┌────────────┐  ┌──────────────┐  ┌────────────────────────┐   │
│  │  Drizzle   │  │    BullMQ    │  │      Cloudinary        │   │
│  │    ORM     │  │   (workers)  │  │   (file storage)       │   │
│  └─────┬──────┘  └──────┬───────┘  └────────────────────────┘   │
└────────┼────────────────┼──────────────────────────────────────-┘
         │                │
         ▼                ▼
┌────────────────┐  ┌───────────────┐
│   PostgreSQL   │  │     Redis     │
│   (main DB)    │  │  (BullMQ +    │
│                │  │  Socket.io    │
│                │  │  adapter)     │
└────────────────┘  └───────────────┘
```

---

## Request Lifecycle

1. Request hits Express.
2. `requireAuth` middleware validates the better-auth session cookie, attaches `req.user` and `req.session`.
3. `requirePermission` middleware checks the RBAC permission for the route.
4. `validate` middleware runs the Zod schema for the request body.
5. Controller calls the service.
6. Service runs DB queries via Drizzle and returns data.
7. Controller sends the standard success response shape.
8. On any error, `next(createHttpError(...))` flows to `errorMiddleware` which sends the standard error shape.

---

## Key Concepts

### Agency = Organization

Agencies are modelled as **better-auth Organizations**. This gives member management, email invitations, and org-scoped roles without custom code.

| better-auth term | Platform term    |
| ---------------- | ---------------- |
| Organization     | Agency           |
| Owner            | agency-admin     |
| Member           | agency-moderator |

An agency must be **approved by an admin** before it can post scholarships or take any action.

### Scholarship Types

| Type     | Source                        | Application            |
| -------- | ----------------------------- | ---------------------- |
| internal | Posted by an approved agency  | In-app                 |
| external | Scraped from external websites| Redirect to source URL |

### Alumni

When a student's application is accepted at all steps, they are **automatically marked as alumni**. Alumni appear as available consultants and can be messaged by any student via real-time chat.

---

## Real-time (Socket.io)

Two namespaces:

| Namespace        | Purpose                                          |
| ---------------- | ------------------------------------------------ |
| `/chat`          | Alumni ↔ student real-time messaging + files     |
| `/notifications` | Push in-app notifications to connected clients   |

- Auth on connect: better-auth session validated from the socket handshake.
- Redis adapter is used so Socket.io scales across multiple server instances.
- Presence/online status tracked in the `/chat` namespace.

---

## Job Queue (BullMQ)

All async and scheduled work runs through BullMQ backed by Redis. Nothing blocking runs in the HTTP request lifecycle.

| Queue          | Trigger            | Purpose                                           |
| -------------- | ------------------ | ------------------------------------------------- |
| `scraper`      | Cron schedule      | Scrape external scholarship sources from the DB   |
| `email`        | Event-driven       | Send emails without blocking the request          |
| `notification` | Event-driven       | Create DB notification record + push via Socket.io|

---

## File Uploads (Cloudinary)

All file uploads go through Multer (in-memory buffer) → Cloudinary SDK. Files are organized into folders by purpose:

| Folder                           | Used for                               |
| -------------------------------- | -------------------------------------- |
| `scholarship-hunt/users/`        | Student avatar images                  |
| `scholarship-hunt/agencies/`     | Agency logo and verification documents |
| `scholarship-hunt/scholarships/` | Scholarship cover images and assets    |
| `scholarship-hunt/applications/` | Documents submitted per app step       |
| `scholarship-hunt/chat/`         | Files shared in alumni chat            |

---

## Auth & Access Control

**better-auth handles all auth.** No custom JWT, no custom session management.

Plugins in use:

- **Organization** — agency multi-tenancy
- **RBAC** — `createAccessControl` in `src/lib/rbac.ts`
- **Email verification** — built-in verify flow
- **Password reset** — built-in forgot/reset flow
- **Social login** — Google OAuth

RBAC permissions are checked per route via `requirePermission` middleware. See [auth.md](./auth.md) for full role and permission breakdown.

---

## Notification Delivery

Every notification trigger fires both channels:

1. **Email** — queued via BullMQ `email` worker → Nodemailer + React Email template.
2. **In-app** — queued via BullMQ `notification` worker → DB record created (for offline history) + pushed via Socket.io `/notifications` namespace to connected clients.

---

## Environment & Config

All env vars are validated at startup by `src/env.ts` using `@t3-oss/env-core`. The server refuses to start if any required var is missing. See [CLAUDE.md](../CLAUDE.md#env-variables) for the full variable list.
