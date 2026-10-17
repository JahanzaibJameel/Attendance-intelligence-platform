# Attendance Intelligence Platform

> A modern, responsive attendance analytics **front-end** built with React 18, TypeScript, Vite, and Tailwind CSS v4.

**Status: Prototype / MVP (front-end only).** The UI is polished and fully responsive, theming works end-to-end, and the codebase builds, lints, and passes unit + end-to-end tests cleanly — but **all data is mocked on the client**, there is **no backend** and **no real authentication** (demo session only). See [Known limitations](#-known-limitations) and [docs/ROADMAP.md](docs/ROADMAP.md) for what “production-ready” still requires.

---

## ✨ Features (as implemented)

- **Responsive, mobile-first UI** — verified with no horizontal overflow from 320px to 1440px+. Off-canvas sidebar on mobile, persistent collapsible sidebar on desktop.
- **Light / Dark / System theming** — class-based dark mode with a working toggle, `localStorage` persistence, OS-preference detection, and native `color-scheme` support.
- **Dashboard** — KPI cards, attendance trend chart, at-risk students table, activity feed (mock data via React Query with skeleton loaders).
- **Students** — list, search/filter, bulk actions UI, and a detail view (personal info, performance, recent attendance).
- **Classes, Alerts, Reports, Settings, Profile** — feature-complete screens with realistic sample data.
- **Role-based UI** — `admin` / `teacher` / `student` roles gate routes and navigation (client-side only; see limitations).
- **PWA-ready** — service worker (Workbox), web manifest, icons.
- **Accessible-ish foundations** — labeled interactive controls, keyboard focus, semantic landmarks.
- **Developer experience** — route-level code splitting (`React.lazy` + `Suspense`), typed APIs, strict TypeScript, zero-warning ESLint.

## 🧱 Tech stack

**Runtime (actually used):**
- React 18.3, React Router 6.22, TypeScript 5.9 (strict)
- Vite 6, Tailwind CSS v4 (via `@tailwindcss/postcss`)
- TanStack React Query 5, Framer Motion 11, Chart.js 4 + react-chartjs-2
- lucide-react (icons), sonner (toasts), react-hook-form, date-fns
- vite-plugin-pwa + Workbox (service worker)

**Dev tooling:** ESLint 9 (flat config, `--max-warnings 0`), TypeScript, PostCSS.

> **Note:** A cleanup pass (2026-10-11) removed unused dependencies and dead files. `package.json` now lists only dependencies that are actually imported; a few small items remain (see [docs/DEBT.md](docs/DEBT.md)).

## ✅ Requirements

- Node.js 18+ (20 LTS recommended)
- npm 9+

## 🚀 Quick start

```bash
npm install       # install dependencies
npm run dev       # start the Vite dev server (http://localhost:5173)
npm run build     # type-check + production build to dist/
npm run preview   # preview the production build locally
npm run lint      # run ESLint (fails on any warning)
npm test          # run unit/component tests (Vitest)
npm run typecheck # type-check only (tsc -b)
npm run e2e       # run Playwright smoke tests (builds + previews first)
```

No environment variables are required to run locally. Optional/future variables are documented in [`.env.example`](.env.example).

## 📁 Project structure

```
src/
├── components/
│   ├── analytics/     # AnalyticsProvider, advanced analytics (rule-based, mock)
│   ├── assets/        # Static image assets
│   ├── bulk/          # BulkActionsProvider + UI
│   ├── charts/        # Chart.js wrappers
│   ├── error/         # ErrorBoundary
│   ├── gamification/  # GamificationProvider (XP, level, streak, points)
│   ├── layout/        # TopNavigation, MinimalSidebar (app shell pieces)
│   ├── responsive/    # ResponsiveProvider + breakpoints
│   ├── routing/       # ProtectedRoute, PublicRoute (access-control guards)
│   ├── search/        # AdvancedSearch
│   ├── ui/            # Reusable UI (ThemeToggle, toasts, loaders, etc.)
├── context/           # AppContext (auth/session), ThemeContext (theming)
├── hooks/             # useTheme, useAnalytics, useGamification, useResponsive, ...
├── layout/            # AppLayout (app shell), AuthLayout (auth screens)
├── pages/             # Route screens (dashboard, students, classes, alerts, reports, settings, profile, auth, academics, users, subjects, timetable, analytics, notifications, teachers)
├── routing/           # AppRoutes (route definitions with lazy loading)
├── services/          # demoData.ts (mock data-service), queryUtils.ts (pure helpers), validation.ts
├── styles/            # Tailwind entry (index.css), design tokens
├── test/              # Vitest shared setup (matchMedia + localStorage polyfills)
├── types/             # Shared TypeScript types
└── utils/             # Helpers (date, pwa, performance, id, csv)
```

## 🎨 Theming

Theming is class-based: the `ThemeProvider` (`src/context/ThemeContext.tsx`) toggles a `dark`/`light` class on `<html>`, and every `dark:` utility is wired to that class via a `@custom-variant` in `src/styles/index.css`. The choice persists in `localStorage` and defaults to the OS preference. Full details: [docs/THEMING.md](docs/THEMING.md).

## 📱 Responsive design

Mobile-first Tailwind breakpoints. The app shell (`src/layout/AppLayout.tsx` + `src/components/layout/*`) offsets a fixed header and a sidebar that becomes an off-canvas drawer below the `lg` breakpoint. Strategy and breakpoint map: [docs/RESPONSIVE.md](docs/RESPONSIVE.md).

## 🔐 Access control (client-side only)

`PublicRoute`/`ProtectedRoute` (`src/components/routing/*`) gate routes, and `requiredRole` (`admin`/`teacher`/`student`) hides pages a role can’t access. **This is UI-level gating with a demo session stored in `localStorage`; it is not real authentication.** For security details and posture: [SECURITY.md](SECURITY.md).

## 🧩 State & data

- **Contexts:** `AppProvider` (session), `ThemeProvider` (theme), `ResponsiveProvider`, `GamificationProvider`, `AnalyticsProvider`, `BulkActionsProvider`.
- **Server state:** TanStack React Query wraps the `src/services/demoData.ts` data-service, whose async methods return derived mock data after a short `setTimeout` — so there is no network dependency yet.
- **Persistence:** theme + demo session are stored in `localStorage` only. User actions (toasts, updates) do **not** persist.

## 📦 PWA

A service worker and web manifest are generated at build time (Workbox via `vite-plugin-pwa`), enabling installability and offline shell caching.

## 📜 Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint across the repo (zero warnings allowed) |
| `npm test` | Run unit/component tests once (Vitest) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Type-check only (`tsc -b`) |
| `npm run e2e` | Run Playwright smoke tests (builds + previews, Chromium) |
| `npm run e2e:install` | Install the Playwright Chromium browser |
| `npm run analyze:bundle` | Print per-chunk bundle attribution (Vite build API) |

## 🧪 Testing

- **Unit / component:** Vitest + React Testing Library (`npm test`, or `npm run test:watch`). Covers theme switching + persistence, routing/role guards, shared utilities, date calculations, error-boundary fallback, login form accessibility, the mobile-drawer keyboard behavior (Escape + focus trap/restore), search filter-chip derivation, the demo data-service (list/filter/register/notifications/reports/alert-status/users/terms/holidays/corrections/subjects/timetable), validation helpers (dates/terms/conflicts/users), CSV/summarise/range helpers, and settings/profile validation + persistence. **79 tests.**
- **End-to-end:** Playwright (`npm run e2e`; install the browser once with `npm run e2e:install`). Covers the public login route, the authenticated shell, mobile drawer navigation, the core workflows (mark attendance + corrections, student search, teacher profile, notifications, report + CSV export, derived analytics, users role change, academic term CRUD, subject + timetable CRUD, role-aware access denial, and settings/profile persistence across reload), an accessible attendance `progressbar`, and **runtime axe-core accessibility scans** across login, dashboard (light + dark), students, classes, alerts, settings, profile, teachers, attendance, notifications, analytics, reports, subjects, timetable, users, and academics — **105 substantive tests + 415 viewport-audit permutations (520 total)**, axe **0 critical / 0 serious / 0 color-contrast**.
- **Accessibility:** `eslint-plugin-jsx-a11y` (recommended) is enforced at `--max-warnings 0`; the mobile drawer implements Escape-to-close, focus trapping, and focus restoration; and runtime axe (Playwright) scans login/dashboard/routes/dark/notifications with **0 critical / 0 serious / 0 color-contrast** (contrast remediated and enforced; scans run at reduced motion). Remaining minor/moderate items are tracked — **WCAG conformance is not claimed**. See [docs/PERFORMANCE.md](docs/PERFORMANCE.md) for measured accessibility + Lighthouse + bundle data.

## ⚡ Performance

Route-level code splitting is in place: secondary routes are small, and heavy deps are isolated (chart.js lives only in the lazy `DashboardPage` chunk). Measured bundle sizes and optimization opportunities are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md). Reproduce the per-chunk attribution with `npm run analyze:bundle`.
- **CI:** the GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, type-check, tests, the production build, and the Playwright smoke tests on every push/PR.
- Test files are intentionally excluded from the production `tsc -b` build (see `tsconfig.json` → `exclude`); Vitest and Playwright transform/run them.

## ⚠️ Known limitations

- **No backend / no persistence** — all data is mocked; nothing is saved.
- **No authentication** — the demo login accepts any credentials; roles live in `localStorage` and are user-editable.
- **Starting test coverage** — Vitest unit/component tests and a Playwright smoke suite cover core behavior (theme, routing guards, utilities, login, mobile nav), not every screen; test files are excluded from the app `tsc -b` type-check.
- **Minor technical debt** — a couple of duplicated helper modules, orphaned files (`src/utils/sampleData.ts`, `src/styles/modern-design-tokens.css`), and unused toast implementations remain; tracked in [docs/DEBT.md](docs/DEBT.md).
- **Rule-based “AI”** — analytics are heuristics over sample data, not machine learning.
- The term “enterprise” in some legacy code comments (`src/utils/constants.ts`, `src/styles/design-tokens.css`) does not reflect the current prototype state.

See the full plan to reach production in [docs/ROADMAP.md](docs/ROADMAP.md) and the current backlog in [docs/DEBT.md](docs/DEBT.md).

## 📚 Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — how the app is put together
- [docs/FEATURES.md](docs/FEATURES.md) — route inventory, implemented workflows, demo-only limits, and deferred work
- [docs/THEMING.md](docs/THEMING.md) — the dark/light theme system
- [docs/RESPONSIVE.md](docs/RESPONSIVE.md) — responsive strategy
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md) — bundle sizes, Lighthouse, and accessibility baseline
- [docs/ROADMAP.md](docs/ROADMAP.md) — path to production
- [docs/DEBT.md](docs/DEBT.md) — known issues & cleanup backlog
- [SECURITY.md](SECURITY.md) — security posture & reporting
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to contribute
- [CHANGELOG.md](CHANGELOG.md) — notable changes

## 📄 License

No license file has been added yet. Add one before distributing the project publicly.
