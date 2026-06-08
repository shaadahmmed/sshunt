# Landing Page

The landing page lives at `/` (`src/routes/index.tsx`). It is the only fully public route — no auth required. It is the primary marketing surface for the platform.

---

## Section Map

The page is a single scrollable column of 10 sections rendered in this order:

```
<BackgroundGlow />        fixed decorative radial blobs (position: absolute)
<Navbar />                sticky top navigation bar
<HeroSection />           headline + scholarship carousel
<StatsSection />          4 stat cards (3D flip on hover)
<FeaturesSection />       6 feature cards grid
<SearchDemoSection />     search filter demo UI
<TrackerSection />        application pipeline stepper
<AgencySection />         agency verification demo
<TestimonialsSection />   3 student testimonials
<CtaSection />            call to action
<Footer />                links, socials, copyright
```

All components live in `src/components/landing/`. None accept props — all data is module-level constants.

---

## Root Layout

```tsx
// src/routes/index.tsx
<div className="relative min-h-screen overflow-hidden bg-background text-foreground dark:bg-[#050d0e] dark:text-white">
  <BackgroundGlow />
  {/* sections */}
</div>
```

`overflow-hidden` clips the absolute background blobs. Dark mode uses a near-black `#050d0e` instead of the CSS variable default.

---

## BackgroundGlow

Three large blurred radial circles placed with `position: absolute` to create the ambient glow effect visible throughout the page:

| Position | Color | Size | Blur |
| -------- | ----- | ---- | ---- |
| Top center (`top-[-150px]`) | `emerald-500/20` | 600×600px | 120px |
| Top right (`right-[-100px]`) | `blue-500/10` | 400×400px | 100px |
| Bottom left (`left-[-100px]`) | `emerald-500/10` | 500×500px | 100px |

These are purely decorative — no animations.

---

## Navbar

**File:** `src/components/landing/Navbar.tsx`

Sticky (`sticky top-0 z-50`) with glassmorphism — `bg-background/70 backdrop-blur-xl`. Dark: `dark:bg-[#050d0e]/70`.

**Structure:**

```
Left: Logo (SVG) + "Scholarship Hunt"
Center: Nav links (hidden on mobile, visible lg+)
Right: <BetterAuthHeader /> + <ThemeToggle />
```

**Nav links** (anchor hrags):

| Label | href |
| ----- | ---- |
| Features | `#features` |
| Universities | `#` (placeholder) |
| Agencies | `#agencies` |
| Track Apps | `#tracker` |
| Alumni | `#alumni` |

**`<BetterAuthHeader />`** — `src/integrations/better-auth/header-user.tsx`. Renders a sign-in link when unauthenticated, or the user's avatar/menu when logged in.

**Known gap:** The mobile nav links are hidden with `hidden lg:flex` but there is no mobile hamburger menu or drawer. Mobile users have no access to the anchor links.

---

## HeroSection

**File:** `src/components/landing/HeroSection.tsx`

Full two-column layout: left panel has the headline and CTAs; right panel is the scholarship carousel widget.

### Left panel

```
Badge pill: "The Future of Scholarship Search"
h1: "Find Your Dream Scholarships / Without the Scams."
  (gradient span for "Without the Scams.")
Subtext paragraph
Search bar (decorative — no routing)
Country filter pills: 🇺🇸 USA  🇬🇧 UK  🇩🇪 Germany  🇨🇦 Canada  🇯🇵 Japan
Two CTA buttons: "Find Scholarship" (→ /auth/signup) · "How it Works" (no-op)
```

The search bar and country pills are **decorative UI** — they have no query routing, no form submission, and no state. Clicking the Search button and the country pills does nothing.

### Right panel — Scholarship Carousel

A live-updating card widget showing one scholarship at a time from an array of 5 mock scholarships.

**Mock data** (hardcoded in file):

| Name | Country | Tag |
| ---- | ------- | --- |
| DAAD Scholarship 2025 | Germany | Popular |
| Chevening Scholarship | UK | Closing Soon (urgent) |
| Erasmus Mundus 2026 | Europe | New |
| MEXT Scholarship | Japan | Government |
| Vanier Canada Graduate | Canada | PhD Only |

**Auto-advance:** `setInterval` at 3800ms cycles forward. Pauses on `onMouseEnter`, resumes on `onMouseLeave`.

**Navigation:** Prev / Next chevron buttons. Dot indicators below (active dot is wider: `w-6`).

**"Up next" mini-list** shows the next 2 scholarships after the active one.

**Direction-aware CSS animations** — when advancing, the card plays `landingCardUp`; when going back, `landingCardDown`. These are `@keyframes` in `styles.css`:

```css
@keyframes landingCardUp {
  from { opacity: 0; transform: translateY(38px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0)    scale(1);    }
}
@keyframes landingCardDown {
  from { opacity: 0; transform: translateY(-38px) scale(0.96); }
  to   { opacity: 1; transform: translateY(0)     scale(1);    }
}
```

Applied via `.hero-scholarship-card-up` / `.hero-scholarship-card-down` class swap on `key={currentScholarship.name}` remount.

**Per-card color glow** — a `--card-glow` CSS variable drives a top-edge gradient on the card via `::before`:

```css
.hero-scholarship-card::before {
  background: linear-gradient(90deg, transparent, var(--card-glow), transparent);
}
```

**Deadline progress bar** — `.landing-progress-fill` animates width 0 → 100% over 3.8s (`landingProgress` keyframe). It resets on each card change because the element remounts.

**Floating animation** — the entire carousel widget has `.landing-float-slow` which applies `landingFloat` — a 7s vertical bob of ±10px.

---

## StatsSection

**File:** `src/components/landing/StatsSection.tsx`

4 cards in a `grid-cols-1 → md:grid-cols-2 → xl:grid-cols-4` grid. Each card is **200px tall** with a CSS 3D flip on hover.

**Stats (hardcoded):**

| Icon | Number | Title |
| ---- | ------ | ----- |
| 🎓 | 12K+ | Verified Scholarships |
| 🏛️ | 3,400+ | Trusted Universities |
| 🛡️ | 98% | Scam-Free Rate |
| 🚀 | 50K+ | Students Helped |
|

**Front face** — icon + large gradient number + subtitle text.  
**Back face** — description text centered (revealed on hover by 180° Y rotation).

```css
/* triggered by group-hover */
group-hover:[transform:rotateY(180deg)]
/* both faces use [backface-visibility:hidden] */
```

Each card has `.landing-stat-float` (6s float) with `animationDelay: index * 0.8s` so the four cards bob at offset phases.

---

## FeaturesSection

**File:** `src/components/landing/FeaturesSection.tsx`  
**Anchor:** `id="features"`

Section header + 6 cards in `grid-cols-1 → md:grid-cols-2 → xl:grid-cols-3`.

**Feature cards (hardcoded):**

| Icon | Title |
| ---- | ----- |
| 🔍 | Scholarship Search |
| 🏛️ | University Catalog |
| ✅ | Agency Verification |
| 🎯 | Smart Recommendations |
| 📋 | Application Tracker |
| 🎓 | Alumni Consultation |

Each card has:
- Hover lift: `hover:-translate-y-2` with `transition duration-500`
- Hover border: `hover:border-emerald-400/30`
- Hover glow: an absolutely-positioned blurred circle fades in with `group-hover:opacity-100`
- Icon box scales up: `group-hover:scale-110`
- Staggered `transitionDelay: index * 60ms` on the card itself

The section header, cards, and card sub-items all have the `.reveal` class applied — **see Known Gaps below.**

---

## SearchDemoSection

**File:** `src/components/landing/SearchDemoSection.tsx`  
**Anchor:** `id="search"` (not linked from nav)

Two-column layout: left has copy + benefit list; right is a mock search UI.

**Left column:**
- "Smart Search" label pill
- Headline + description
- 3 benefit items with `✦` icon badge: Scam Detection · Real Deadlines · Direct Links
- "Browse All Scholarships →" button (no-op)

**Right column — mock search demo:**

The demo UI is entirely static. No state changes, no actual filtering.

- 4 filter pills: All / Fully Funded / Partial / Government (clicking does nothing)
- 2 `<Select>` dropdowns: Country + Degree (functional as UI primitives, but not wired to results)
- 3 hardcoded result rows with match percentages:

| Flag | Name | Match |
| ---- | ---- | ----- |
| 🇬🇧 | Chevening Scholarship | 94% |
| 🇯🇵 | MEXT Scholarship | 88% |
| 🇪🇺 | Erasmus Mundus 2026 | 82% |

- Footer: "View all 12,000+ scholarships →" (no-op)

The `.reveal` class is on both columns.

---

## TrackerSection

**File:** `src/components/landing/TrackerSection.tsx`  
**Anchor:** `id="tracker"`

A static demo of the application pipeline UI with hardcoded stage data.

**Pipeline steps:**

| Step | State | Styling |
| ---- | ----- | ------- |
| Applied | done | `emerald-400/10` bg, `emerald-400` text, `✓` icon |
| Under Review | done | same |
| Interview | current | `blue-400/10` bg, `shadow-[0_0_25px_rgba(96,165,250,0.3)]`, `→` icon |
| Accepted | pending | `muted/50` bg |
| Decision | pending | `muted/50` bg |

Connecting lines between steps use gradient fills that transition from emerald → blue → transparent as the pipeline progresses.

**Detail panel** below the stepper shows:
- Current Stage: "Interview Stage" with amber "Action Required" badge
- 3 detail cards: Scholarship (DAAD 2025) · Interview Date (Oct 28, 2025) · Resources Ready (3 prepared)

All data is hardcoded. The `.reveal` class is on the section header and the tracker card.

---

## AgencySection

**File:** `src/components/landing/AgencySection.tsx`  
**Anchor:** `id="agencies"`

Two-column layout with a live-looking agency verification demo on the left and copy on the right.

**Left column — verification demo:**

- Agency name input + "Verify →" button (button is decorative)
- Verified agency card (emerald theme):
  - Name: "EduPath Consultancy — VERIFIED"
  - 4 stat cells: Licensed Since 2019 · Students Served 2,340+ · Complaint Rate 0.2% · Rating 4.8/5
- Unverified agency card (red theme):
  - Name: "GlobalVisa Pro — NOT VERIFIED"
  - "3 fraud reports filed. Avoid this agency."

**Right column:**
- "Agency Verification" label pill
- Headline + description
- 4 bullet points with `✦` icon badge

The `.reveal` class is on both columns (with `transitionDelay: "100ms"` on the right column).

---

## TestimonialsSection

**File:** `src/components/landing/TestimonialsSection.tsx`  
**Anchor:** `id="alumni"`

3 testimonial cards in `grid-cols-1 → lg:grid-cols-3`.

**Testimonials (hardcoded):**

| Name | Route | Avatar color |
| ---- | ----- | ------------ |
| Fatima Rahman | Bangladesh → Germany | violet |
| Arjun Sharma | India → UK | blue |
| Mei Lin | Vietnam → Canada | emerald |

Each card has a large decorative `"` opener in `emerald-400/20`, the quote text, and an avatar initials circle. Staggered `transitionDelay: index * 80ms`.

The `.reveal` class is on the section header and each card.

---

## CtaSection

**File:** `src/components/landing/CtaSection.tsx`

Centered call-to-action with a large background glow radial.

- Label pill: "Your Scholarship Awaits"
- Large headline with gradient `<em>`: "Your scholarship / *is waiting for you*"
- Subtext
- Two buttons: "Start for Free →" (→ `/auth/signup`) · "Watch Demo" (no-op)
- Trust line: "Free forever · No credit card required · 12,000+ verified scholarships"

The `.reveal` class is on the headline, subtext, button row, and trust line.

---

## Footer

**File:** `src/components/landing/Footer.tsx`

4-column grid (`grid-cols-1 → lg:grid-cols-4`):

**Col 1:** Logo + tagline  
**Col 2–4:** Link columns

| Column | Links |
| ------ | ----- |
| Platform | Scholarships · Universities · Agencies · Track Apps |
| Students | Register (→ `/auth/signup`) · Alumni Network · Resources · Blog |
| Company | About · Mission · Privacy · Contact |

All links except "Register" are `href="#"` placeholders.

Bottom bar: copyright · Twitter · LinkedIn · GitHub social links (all `href="#"`).

---

## Current Animation System

The landing page currently uses two animation mechanisms — one working, one broken.

### Working: CSS keyframe animations

All animations on the Hero section are fully functional via `styles.css` keyframes:

| CSS class | Effect | Duration |
| --------- | ------ | -------- |
| `.landing-float-slow` | Vertical bob ±10px | 7s infinite |
| `.landing-stat-float` | Vertical bob ±10px | 6s infinite, staggered |
| `.live-dot::after` | Pulsing ring expand | 2s infinite |
| `.hero-scholarship-card-up` | Card slides in from below (38px) | 420ms |
| `.hero-scholarship-card-down` | Card slides in from above (−38px) | 420ms |
| `.landing-progress-fill` | Deadline bar width 0 → 100% | 3.8s |

### Broken: `.reveal` scroll-reveal system

The `.reveal` class is applied to section headers, cards, and text blocks throughout the page — 15+ elements. The intent is scroll-triggered fade-in-up animations. **The system is not implemented:**

- `.reveal` has no CSS definition in `styles.css`
- There is no `IntersectionObserver` setup anywhere in the codebase
- No hook or utility that adds `is-visible` or equivalent class on scroll
- Result: elements with `.reveal` render with no special styling at all — they appear immediately, as if the class wasn't there

**This is the primary animation gap on the landing page.**

---

## Animation Plan (Motion)

Install: `pnpm add motion`

### Replace `.reveal` with Motion scroll animations

The correct fix is to replace the broken `.reveal` class pattern with Motion's `whileInView` prop — no IntersectionObserver boilerplate needed.

**Reusable component (put in `src/components/landing/Reveal.tsx`):**

```tsx
import { motion } from "motion/react"

interface RevealProps {
  children: React.ReactNode
  delay?: number
  className?: string
}

export function Reveal({ children, delay = 0, className }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {children}
    </motion.div>
  )
}
```

Replace every `className="reveal ..."` instance with `<Reveal className="...">` wrapper. `viewport={{ once: true }}` ensures it only plays once — no re-firing on scroll up.

**Staggered section grids (Features, Testimonials):**

```tsx
// Parent orchestrates children via variants
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
}
const item = {
  hidden: { opacity: 0, y: 32 },
  show:  { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] } },
}

<motion.div
  className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
  variants={container}
  initial="hidden"
  whileInView="show"
  viewport={{ once: true, margin: "-60px" }}
>
  {features.map(feature => (
    <motion.div key={feature.title} variants={item} className="group ...">
      {/* feature card content */}
    </motion.div>
  ))}
</motion.div>
```

Remove `transitionDelay: index * 60ms` from individual cards — the parent `staggerChildren` handles it.

### Hero section — entrance on mount

The hero section currently has no entrance animation (it is above the scroll viewport). Add a mount animation:

```tsx
// Left panel slides in from left
<motion.div
  initial={{ opacity: 0, x: -32 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
>
  {/* headline, search bar, CTAs */}
</motion.div>

// Badge pill fades in first
<motion.div
  initial={{ opacity: 0, scale: 0.9 }}
  animate={{ opacity: 1, scale: 1 }}
  transition={{ duration: 0.4, delay: 0.1 }}
/>

// h1 words stagger
<motion.h1
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.2, duration: 0.5 }}
/>

// Country pills stagger
{countries.map((c, i) => (
  <motion.div
    key={c}
    initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay: 0.4 + i * 0.05 }}
  />
))}
```

```tsx
// Right carousel panel slides in from right, slightly delayed
<motion.div
  initial={{ opacity: 0, x: 40 }}
  animate={{ opacity: 1, x: 0 }}
  transition={{ duration: 0.6, delay: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
>
```

### Hero carousel — upgrade to Motion

The current CSS class swap (`landingCardUp` / `landingCardDown`) works but can be upgraded to Motion for consistency with the rest of the page:

```tsx
import { AnimatePresence, motion } from "motion/react"

const variants = {
  enter:  (d: "up" | "down") => ({ opacity: 0, y: d === "up" ? 38 : -38, scale: 0.96 }),
  center: { opacity: 1, y: 0, scale: 1 },
  exit:   (d: "up" | "down") => ({ opacity: 0, y: d === "up" ? -24 : 24, scale: 0.98 }),
}

<AnimatePresence mode="wait" custom={carouselDirection}>
  <motion.div
    key={currentScholarship.name}
    custom={carouselDirection}
    variants={variants}
    initial="enter"
    animate="center"
    exit="exit"
    transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
    className="hero-scholarship-card"
    style={{ "--card-glow": currentScholarship.glow } as CSSProperties}
  >
    {/* card content */}
  </motion.div>
</AnimatePresence>
```

Remove `.hero-scholarship-card-up` / `.hero-scholarship-card-down` classes when this migration is done.

### Stats cards — number count-up

When the stats section enters the viewport, count the numbers up from 0:

```tsx
import { useMotionValue, useTransform, animate, useInView } from "motion/react"

function AnimatedNumber({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })
  const count = useMotionValue(0)
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString() + suffix)

  useEffect(() => {
    if (isInView) animate(count, value, { duration: 1.4, ease: "easeOut" })
  }, [isInView])

  return <motion.span ref={ref}>{rounded}</motion.span>
}
```

### CTA section — headline word reveal

The CTA headline is large enough to warrant a word-by-word stagger:

```tsx
const words = ["Your", "scholarship"]

<motion.h2
  initial="hidden"
  whileInView="show"
  viewport={{ once: true }}
>
  {words.map((word, i) => (
    <motion.span
      key={word + i}
      variants={{
        hidden: { opacity: 0, y: 24 },
        show: { opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } },
      }}
      className="inline-block mr-[0.3em]"
    >
      {word}
    </motion.span>
  ))}
</motion.h2>
```

### Navbar — scroll-aware border

Add a subtle border that fades in once the user scrolls past the hero:

```tsx
import { useScroll, useTransform, motion } from "motion/react"

const { scrollY } = useScroll()
const borderOpacity = useTransform(scrollY, [0, 80], [0, 1])

<motion.header style={{ borderColor: `rgba(var(--border), ${borderOpacity})` }}>
```

---

## Known Gaps / Improvements

- **`.reveal` scroll animations not working:** The class is applied throughout the page but has no CSS definition and no IntersectionObserver. Every scroll-reveal animation on the page below the hero is missing. Fix: replace with Motion `whileInView` using the `Reveal` component above.
- **Hero search bar is decorative:** The search input and country pills do nothing. Wiring them to navigate to a filtered scholarship list at `/home?q=...` would make the hero immediately functional.
- **"How it Works" button is a no-op:** Intended to open a modal or navigate to a demo section. Not yet implemented.
- **"Watch Demo" button in CtaSection is a no-op:** Same — no modal, no demo route.
- **Mobile navbar missing:** Nav links are `hidden lg:flex`. There is no hamburger menu, slide-out drawer, or bottom nav for mobile users.
- **Footer links are mostly `href="#"`:** Platform, Students (except Register), and Company columns all point to placeholder anchors. These pages don't exist yet.
- **Social links are `href="#"`:** Twitter, LinkedIn, and GitHub in the footer have no real URLs.
- **All landing data is hardcoded:** Stats (12K+, 3,400+, etc.), scholarship cards, search results, testimonials, agency data — everything is mock. These should eventually come from real API data or at minimum CMS-managed content.
- **Carousel autoplay doesn't pause on tab visibility change:** If the user switches tabs, the interval keeps firing. Add a `visibilitychange` listener that mirrors the mouse-enter pause behavior.
- **`<BetterAuthHeader>` behavior not documented:** The header component renders differently for authenticated vs unauthenticated users — but its implementation details aren't covered here. See the auth documentation.
- **Hero progress bar resets on each card change:** `.landing-progress-fill` animates over 3.8s matching the carousel interval. When the card changes, the element remounts and the bar restarts. This is intentional but the timing drifts slightly if the user pauses and resumes hover — the bar and the auto-advance timer can fall out of sync.
