# Architecture

This document describes how the Attendance Intelligence Platform front-end is actually structured today.

## Overview

A single-page React application rendered entirely in the browser. There is **no server component**; data is mocked on the client. State is split between React Context providers (app/session, theme, responsive, gamification, analytics, bulk actions) and TanStack React Query (which currently returns derived mock data).

## Provider composition

`src/App.tsx` nests providers in this order (outermost → innermost):

1. `ErrorBoundary` — catches render/runtime errors, shows a themed fallback.
2. `QueryClientProvider` — TanStack React Query (retry, `staleTime`, reconnect refetch).
3. `AppProvider` — demo session/auth state, persisted to `localStorage` (`isAuthenticated`, `user`). Initialized synchronously to avoid a routing redirect race on deep links/refresh.
4. `ResponsiveProvider` — breakpoints and viewport helpers.
5. `PWAProvider` — install/offline hooks around the service worker (`src/utils/pwa.tsx`).
6. `ThemeProvider` — light/dark/system theme; toggles the `dark`/`light` class on `<html>` (`src/context/ThemeContext.tsx`).
7. `GamificationProvider` — XP, level, streak, points (`src/components/gamification/GamificationContext.tsx`; the framer-motion display components live separately in `GamificationProvider.tsx` and are lazy-loaded with the dashboard).
8. `AnalyticsProvider` — rule-based insights derived from sample data (`src/components/analytics/AdvancedAnalytics.tsx`).
9. `BulkActionsProvider` — selection + bulk operations state (`src/components/bulk/BulkActionsContext.tsx`).
10. `Router` → `AppRoutes`, plus a global `Toaster` (sonner).

## Routing & access control

- `src/routing/AppRoutes.tsx` defines routes with `React.lazy` + `Suspense` for code splitting.
- Guard components live in `src/components/routing/ProtectedRoute.tsx`:
  - `ProtectedRoute` — requires an authenticated demo session; optional `requiredRole` (`admin` | `teacher` | `student`); unauthenticated → `/login`, wrong role → Access Denied.
  - `PublicRoute` — redirects authenticated users away from `/login`.
- **App shell:** `AppLayout` (`src/layout/AppLayout.tsx`) renders the shell once for protected routes:
  - `TopNavigation` (`src/components/layout/TopNavigation.tsx`) — fixed header (h-16): logo, mobile menu button (opens the sidebar drawer), search, theme toggle, notifications, user menu.
  - `MinimalSidebar` (`src/components/layout/MinimalSidebar.tsx`) — fixed sidebar (`top-16`): persistent and collapsible on desktop; an off-canvas drawer with a backdrop on mobile. Open/close is controlled by `AppLayout` (`isMobileOpen`), opened from the header menu button and closed on navigation or backdrop tap.
  - `main` — content area, offset for the fixed header (`pt-16`) and, on desktop, the fixed sidebar (`lg:pl-16 xl:pl-64`).
- `AuthLayout` (`src/layout/AuthLayout.tsx`) wraps public auth routes.

## Theming

Class-based dark mode, fully described in [docs/THEMING.md](docs/THEMING.md). In short: `ThemeProvider` sets a `dark`/`light` class on `<html>`; `src/styles/index.css` declares `@custom-variant dark (&:where(.dark, .dark *));` so every `dark:` utility responds to that class; design tokens live in `src/styles/design-tokens.css` and the Tailwind color palette in `@theme` in `src/styles/index.css`.

## Data layer

- There is **no HTTP client being called** and **no backend**. All data is mocked on the client.
- The single source of mock data lives in **`src/services/demoData.ts`** — a deterministic in-memory data-service exposing an async, fetch-like API (`listStudents`, `getRegister`, `saveRegister`, `listSubjects`, `listTerms`, `listHolidays`, `listUsers`, `listAlerts`, `listTimetable`, CRUD methods, `correctAttendance`, etc.) that resets on reload. A few screens import derived arrays directly (e.g. `allStudents`, `allClasses`) from the same module.
- Pure, framework-free helpers in **`src/services/queryUtils.ts`** (`filterStudents`, `sortStudents`, `paginate`, `summarizeAttendance`, `buildCsv`, `summarizeByClass`, `filterByDateRange`) and **`src/services/validation.ts`** (ISO date/term/schedule-conflict validation) are shared across pages and unit-tested so business logic is never duplicated.
- Screens wrap these in React Query (`useQuery`) so loading skeletons and error states are exercised; the query functions resolve after a short `setTimeout`, not from hardcoded per-page constants.
- `src/utils/sampleData.ts` (randomized generator) and `src/utils/constants.ts` are **unused** — tracked in [docs/DEBT.md](docs/DEBT.md).

To swap in a real backend later: replace `demoData` methods with `fetch`/client calls behind the same interface (see [docs/ROADMAP.md](docs/ROADMAP.md)).

## Styling

- Tailwind CSS v4 via `@tailwindcss/postcss`.
- The Tailwind configuration lives in CSS: `@import 'tailwindcss';`, a `@custom-variant dark`, and an `@theme` block defining the color palette (`primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `info`, `surface`, `dark`) in `src/styles/index.css`.
- `src/styles/design-tokens.css` adds semantic CSS variables (`--bg-*`, `--text-*`, `--surface-*`, `--border-*`) and global transitions.
- `src/styles/modern-design-tokens.css` exists but is **not imported** anywhere (orphaned — tracked in [docs/DEBT.md](docs/DEBT.md)).
- Reusable component styles are implemented inline with Tailwind utilities (with paired `dark:` classes) inside the components themselves; the old `src/styles/ComponentStyles.module.css` was removed in the 2026-10-11 cleanup.
- The JS `tailwind.config.js` is **not present** (Tailwind v4 doesn’t load it without an `@config` directive); the Tailwind config lives entirely in the `@theme` block of `src/styles/index.css`.

## Build & tooling

- `vite.config.ts` — Vite + React plugin + `vite-plugin-pwa` (Workbox service worker + manifest). Sourcemaps are **disabled** (`build.sourcemap: false`).
- `tsconfig.json` (used by `tsc -b`) is strict but keeps `noUnusedLocals: false`; a stricter `tsconfig.node.json` (with `noUnusedLocals: true`) covers `vite.config.ts` only.
- ESLint flat config enforces a zero-warning policy (`npm run lint`).

## Notable design decisions

- **Single app shell.** `AppLayout` (TopNavigation + MinimalSidebar) is the one navigation system; other historical navigation components are unused.
- **Synchronous auth init.** Session state is read from `localStorage` during `useState` initialization so route guards are correct on first paint.
- **CSS-variable-driven token surfaces** paired with class-based dark mode for consistent theming without duplicating color scales.

See [docs/DEBT.md](docs/DEBT.md) for inconsistencies that remain (duplicate constants modules, unused toast implementations, orphaned files).
