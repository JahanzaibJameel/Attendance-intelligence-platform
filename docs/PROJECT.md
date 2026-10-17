# Attendance Intelligence Platform — Project Overview

> A responsive, themeable attendance‑analytics **front-end** built with React 18, TypeScript, Vite 6, and Tailwind CSS v4, with automated testing, accessibility coverage, and bundle analysis.

**Status: front-end portfolio prototype.** All data is **mocked on the client**; authentication is a **demo session stored in `localStorage`** (accepted by any login). There is **no backend, no server, and no real auth**. It is a demonstration of front-end engineering — it is **not** a production or enterprise system, and no WCAG/Lighthouse "production" claim is made. See [docs/ROADMAP.md](docs/ROADMAP.md).

---

## 1. What it is (and isn’t)

- **Is:** a single-page React app: dashboard, students (directory + detail), teachers (directory + detail), classes, attendance register + corrections, analytics, alerts (interactive), reports (CSV export), subjects (CRUD), timetable (CRUD), users & roles (admin), academics (terms/holidays), notifications, settings, profile, and auth screens; light/dark/system theming; responsive layout; charts; PWA scaffolding; role-gated routing UI; animation.
- **Isn’t:** connected to any API. “Login” accepts any credentials. Mutations don’t persist. Analytics are rule-based heuristics, not ML.

## 2. Tech stack (actually used)

React 18.3 · React Router 6.22 · TypeScript 5.9 (strict) · Vite 6 · Tailwind CSS v4 (`@tailwindcss/postcss`) · TanStack Query 5 · Framer Motion 11 · Chart.js 4 · lucide-react · sonner · react-hook-form · date-fns · vite-plugin-pwa (Workbox).
Testing: Vitest 4 + React Testing Library · Playwright 1.64 + @axe-core/playwright. See `package.json`.

## 3. Architecture

- **Entry & providers** (`src/App.tsx`): `ErrorBoundary → QueryClientProvider → AppProvider → ResponsiveProvider → PWAProvider → ThemeProvider → GamificationProvider → AnalyticsProvider → BulkActionsProvider → Router(AppRoutes) + Toaster`.
- **Routing** (`src/routing/AppRoutes.tsx` + `src/components/routing/ProtectedRoute.tsx`): React Router 6 with `React.lazy` route-level code splitting; `ProtectedRoute`/`PublicRoute` guards (in `src/components/routing/`); `requiredRole` (`admin`/`teacher`/`student`) for UI gating; React Router v7 future flags enabled to silence navigation warnings.
- **App shell** (`src/layout/AppLayout.tsx` + `src/components/layout/*`): fixed `TopNavigation` + collapsible/off-canvas `MinimalSidebar`; `AppLayout` owns the mobile-drawer state.
- **Theming** (`src/context/ThemeContext.tsx`, `src/styles/`): class-based dark mode via `@custom-variant dark`; tokens in `@theme` (index.css) + semantic CSS variables (design-tokens.css). See [docs/THEMING.md](docs/THEMING.md).
- **State:** React Context providers + React Query (`staleTime`, retry). The unused Zustand `store/*` layer has been removed as dead code.
- **Data layer** (`src/services/`): `demoData.ts` is a deterministic in-memory mock data-service behind an async API (`listStudents`, `getRegister`, `saveRegister`, CRUD for subjects/terms/holidays/users/timetable, `correctAttendance`, etc.) that resets on reload; `queryUtils.ts` and `validation.ts` hold pure, shared, unit-tested helpers. No HTTP client is in use; React Query wraps these mock methods.
- **Entry optimization (this session):** Framer Motion was split out of the shell into a lazy chunk; the entry dropped ≈382 KB → ≈277 KB transfer, and the login route is framer-free.

See [ARCHITECTURE.md](../ARCHITECTURE.md) for detail.

## 4. Responsive design

Mobile-first Tailwind breakpoints; verified **no horizontal overflow from 320px → 1440px**. Off-canvas drawer below `lg`; collapsible sidebar on desktop. Details: [docs/RESPONSIVE.md](docs/RESPONSIVE.md).

## 5. Accessibility

- **Static:** `eslint-plugin-jsx-a11y` (recommended) enforced at `--max-warnings 0`. Genuine violations were fixed (labels, select names, button names, menubar semantics), not suppressed.
- **Runtime:** Playwright + axe-core scan `/login`, `/dashboard` (light+dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, `/teachers`, `/attendance`, `/notifications`, `/analytics`, `/reports`, `/subjects`, `/timetable`, `/users`, and `/academics`, plus an open notifications menu.
- **Fixed defects:** icon-only buttons/selects/checkbox/avatar given accessible names; the drawer has Escape-to-close + focus trap + focus restoration; the attendance bar is a `role="progressbar"`; and contrast tokens remediated (secondary text, solid primary buttons, KPI dark variants).
- **Current state:** **0 axe violations of any impact on every scanned page** (critical, serious, contrast, heading-order, login `region`/`landmark-one-main`, and the menubar/`aside` landmark role all resolved; scans run at reduced motion + settle, contrast enforced). **WCAG conformance is still not claimed** beyond the scanned pages/aspects. Fixes: [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## 6. Testing

- **Unit / component (Vitest, 79 tests):** theme switching + persistence, routing/role guards, shared utilities, date calculations, error-boundary fallback, login accessible markup, the mobile-drawer keyboard behavior, search filter-chips, the demo data-service (list/filter/register/notifications/reports/alert-status/users/terms/holidays/corrections/subjects/timetable), validation helpers (dates/terms/conflicts/users), CSV/summarise/range helpers, and settings/profile validation + persistence.
- **E2E (Playwright, 520 tests across 6 files):** login render + mobile no-overflow, authenticated shell, mobile drawer navigation, attendance progressbar, core workflows (CSV export, subjects/timetable CRUD, derived analytics, users role change, attendance correction, role-aware access denial, settings/profile persistence), and 105 axe-core accessibility scans across 18 pages/states (0 violations).
- **CI** (`.github/workflows/ci.yml`): `npm ci → lint → tsc -b → vitest → build → playwright` (least-privilege `contents: read`, concurrency cancel).
- Verified **clean-install reproducible** via an isolated `npm ci` copy (all gates green).
- See [CONTRIBUTING.md](../CONTRIBUTING.md).

## 7. Performance (measured, not estimated)

- **Bundle:** entry ≈277 KB transfer (after removing framer-motion from the shell); chart.js isolated to the lazy `DashboardPage` chunk; other routes 2–12 KB. Reproduce with `npm run analyze:bundle`.
- **Lighthouse** (mobile emulation + simulated throttling, production build served by `vite preview`), measured on the public `/login` route: **Perf 89, A11y 88, LCP 2509 ms, CLS 0.00, TBT 0 ms, transfer ≈110 KB**. **INP is a field metric Lighthouse does not report**; the authenticated dashboard could not be measured (Lighthouse can’t seed the demo `localStorage` session). No Lighthouse score is claimed beyond these measured values.
- Details + recommendations: [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## 8. Known limitations & next steps

1. **Broader a11y validation** across more routes/states (cognitive criteria are not asserted) and a verified re-scan on every PR.
2. **Lazy route prefetch** for faster navigation (verify no initial-network regression).
3. Continue toward a **real backend + auth + persistence** (roadmap); keep demo auth only for the prototype.

## 9. Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # Vitest
npm run e2e       # Playwright (builds + previews; run `npm run e2e:install` once)
npm run build && npm run analyze:bundle
```
