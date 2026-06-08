# Build Tracker

Progress log for Scholarship Hunt frontend. Phases are sequential; within a phase, tasks are ordered. Docs in `docs/` are the source of truth for each feature.

**Current version:** `0.6.0`

---

## Status Legend

| Symbol | Meaning                        |
| ------ | ------------------------------ |
| ✅     | Complete and committed         |
| 🔨     | Built, pending commit/push     |
| ⏳     | Not started                    |
| ⚠️     | Known issue / deferred         |

---

## Phase 1 — Auth Foundation ✅

**Commit:** `feat: Phase 1 — auth routes, query foundation, form components`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Login page | `src/routes/auth/login.tsx` | ✅ |
| Signup page | `src/routes/auth/signup.tsx` | ✅ |
| Agency signup page | `src/routes/auth/agency-signup.tsx` | ✅ |
| Email verification page | `src/routes/auth/verify-email.tsx` | ✅ |
| Forgot password page | `src/routes/auth/forgot-password.tsx` | ✅ |
| Reset password page | `src/routes/auth/reset-password.tsx` | ✅ |
| Auth layout wrapper | `src/routes/auth.tsx` | ✅ |
| Protected layout guard | `src/routes/_protected.tsx` | ✅ |
| Auth query file | `src/queries/auth.ts` | ✅ |

---

## Phase 2 — Onboarding ✅

**Commit:** `feat: Phase 2 — student & agency onboarding, auth guards, port-4000 callback URLs`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Student onboarding page | `src/routes/_protected/onboarding.tsx` | ✅ |
| Agency onboarding page | `src/routes/_protected/agency-onboarding.tsx` | ✅ |
| Onboarding types + query file | `src/queries/onboarding.ts` | ✅ |

---

## Phase 3 — Agency Dashboard ✅

**Commit:** `feat: Phase 3 — agency dashboard, profile, scholarship CRUD, application review`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Agency layout wrapper | `src/routes/agency.tsx` | ✅ |
| Agency dashboard | `src/routes/agency/dashboard.tsx` | ✅ |
| Agency profile | `src/routes/agency/profile.tsx` | ✅ |
| Scholarship list | `src/routes/agency/scholarship/index.tsx` | ✅ |
| Scholarship create | `src/routes/agency/scholarship/create.tsx` | ✅ |
| Scholarship detail/edit | `src/routes/agency/scholarship/$id.tsx` | ✅ |
| Scholarship applications review | `src/routes/agency/scholarship/$id_/applications.tsx` | ✅ |
| Agency query file | `src/queries/agency.ts` | ✅ |

---

## Phase 4 — Student Scholarship & Applications ✅

**Commit:** `feat: Phase 4 — student scholarship browse, detail, apply, and application tracker`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Scholarships layout | `src/routes/_protected/scholarships.tsx` | ✅ |
| Scholarship browse (list + filters + pagination) | `src/routes/_protected/scholarships/index.tsx` | ✅ |
| Scholarship detail + apply flow | `src/routes/_protected/scholarships/$id.tsx` | ✅ |
| Applications layout | `src/routes/_protected/applications.tsx` | ✅ |
| Application tracker (list + filter tabs) | `src/routes/_protected/applications/index.tsx` | ✅ |
| Application detail + step timeline + withdraw | `src/routes/_protected/applications/$applicationId.tsx` | ✅ |
| Scholarship query file | `src/queries/scholarship.ts` | ✅ |
| Application query file | `src/queries/application.ts` | ✅ |
| Recommendation query file | `src/queries/recommendation.ts` | ✅ |

---

## Phase 5 — Student Home & Profile ✅

**Commit:** `feat: Phase 5 — student home dashboard and profile page`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Home dashboard (welcome, quick actions, recent apps, top recs) | `src/routes/_protected/home.tsx` | ✅ |
| Profile page (core, education, tests, social links — inline edit) | `src/routes/_protected/profile.tsx` | ✅ |
| User query file | `src/queries/user.ts` | ✅ |

---

## Phase 6 — Chat & Notifications ✅

**Commit:** `feat: Phase 6 — real-time chat, file attachments, and notification bell`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Chat layout + conversation list | `src/routes/_protected/chat.tsx`, `src/routes/_protected/chat/index.tsx` | ✅ |
| Chat conversation view (real-time messages, file attachments) | `src/routes/_protected/chat/$conversationId.tsx` | ✅ |
| Notification bell component (sidebar popover, socket push) | `src/components/layout/notification-bell.tsx` | ✅ |
| Chat query file | `src/queries/chat.ts` | ✅ |
| Notification query file | `src/queries/notification.ts` | ✅ |

---

## Phase 7 — Alumni Directory ✅

**Commit:** `feat: Phase 7 — alumni directory, profile, sidebar nav, and onboarding gates`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Alumni query file | `src/queries/alumni.ts` | ✅ |
| Alumni layout + onboarding guard | `src/routes/_protected/alumni.tsx` | ✅ |
| Alumni browse (list + filters) | `src/routes/_protected/alumni/index.tsx` | ✅ |
| Alumni profile + start chat | `src/routes/_protected/alumni/$alumniId.tsx` | ✅ |
| Alumni sidebar nav | `src/components/layout/student-sidebar.tsx` | ✅ |
| Global 404 + error boundary | `src/routes/__root.tsx` | ✅ |
| Home recommendations onboarding gate | `src/routes/_protected/home.tsx` | ✅ |
| Notifications 404 graceful fallback | `src/queries/notification.ts` | ✅ |

---

## Phase 8 — Landing Page ✅

**Commit:** `feat: Phase 8 — full landing page with animations`

| Task | File(s) | Status |
| ---- | ------- | ------ |
| Route + page assembly | `src/routes/index.tsx` | ✅ |
| Background glow blobs | `src/components/landing/BackgroundGlow.tsx` | ✅ |
| Sticky glassmorphism navbar (auth-aware) | `src/components/landing/Navbar.tsx` | ✅ |
| Shared scroll-reveal wrapper | `src/components/landing/Reveal.tsx` | ✅ |
| Hero section (direction-aware carousel, AnimatePresence) | `src/components/landing/HeroSection.tsx` | ✅ |
| Stats section (CSS 3D flip cards, staggered float) | `src/components/landing/StatsSection.tsx` | ✅ |
| Features section (6-card stagger grid) | `src/components/landing/FeaturesSection.tsx` | ✅ |
| Search demo section (mock search UI) | `src/components/landing/SearchDemoSection.tsx` | ✅ |
| Tracker section (pipeline stepper) | `src/components/landing/TrackerSection.tsx` | ✅ |
| Agency verification section | `src/components/landing/AgencySection.tsx` | ✅ |
| Testimonials section (3-card stagger) | `src/components/landing/TestimonialsSection.tsx` | ✅ |
| CTA section (word-by-word headline stagger) + Footer | `src/components/landing/CtaSection.tsx`, `src/components/landing/Footer.tsx` | ✅ |

---

## Known Issues & Deferred Decisions

| # | Area | Issue | Severity |
| - | ---- | ----- | -------- |
| 1 | Home | ~~`GET /api/recommendations` requires onboarding — loader 403 crashed the page.~~ Fixed: `useQuery` with `enabled: !onboardingPending`; shows CTA empty state instead. | ~~Medium~~ ✅ |
| 6 | Alumni | ~~`GET /api/alumni` returned 403 when onboarding incomplete.~~ Fixed: `beforeLoad` guard on layout route redirects to `/onboarding` before loader fires. | ~~Medium~~ ✅ |
| 7 | Notifications | ~~`GET /api/notifications` returned 404 — endpoint not yet live on backend.~~ Fixed: `notificationApi.getAll` catches 404 and returns empty page; bell shows "You're all caught up". | ~~Low~~ ✅ |
| 2 | Profile | `PATCH /api/user/tests` and `PATCH /api/user/social-links` are upsert-only — absent entries are **not deleted**. The UI re-submits the full list minus removed items, which is the correct pattern, but removes rely on the user explicitly saving (no auto-save). | Low |
| 3 | Profile | No avatar upload UI. `avatarUrl` accepts a URL string; uploading a file requires a separate Cloudinary upload (no `/api/user/avatar` endpoint exists). Deferred until upload endpoint is confirmed. | Low |
| 4 | Scholarships | Match score breakdown (per-field) is wired in `recommendationQueries.score` but not yet shown on the scholarship detail page. Doc calls for it; UI deferred to Phase 6+ if backend confirms endpoint stability. | Low |
| 5 | Agency | No real-time application count badge on sidebar. Count is fetched on dashboard load; badge goes stale without polling or websocket. Deferred to Phase 6 alongside notifications. | Low |

---

## Query Files

| File | Keys export | API export | Queries export |
| ---- | ----------- | ---------- | -------------- |
| `src/queries/auth.ts` | `authKeys` | `authApi` | `authQueries` |
| `src/queries/onboarding.ts` | `onboardingKeys` | `onboardingApi` | `onboardingQueries` |
| `src/queries/agency.ts` | `agencyKeys` | `agencyApi` | `agencyQueries` |
| `src/queries/scholarship.ts` | `scholarshipKeys` | `scholarshipApi` | `scholarshipQueries` |
| `src/queries/application.ts` | `applicationKeys` | `applicationApi` | `applicationQueries` |
| `src/queries/recommendation.ts` | `recommendationKeys` | `recommendationApi` | `recommendationQueries` |
| `src/queries/user.ts` | `userKeys` | `userApi` | `userQueries` |
| `src/queries/chat.ts` | `chatKeys` | `chatApi` | `chatQueries` |
| `src/queries/notification.ts` | `notificationKeys` | `notificationApi` | `notificationQueries` |
| `src/queries/alumni.ts` | `alumniKeys` | `alumniApi` | `alumniQueries` |
