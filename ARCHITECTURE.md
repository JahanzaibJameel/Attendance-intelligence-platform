# Architecture

This document describes how the Attendance Intelligence Platform front-end is actually structured today.

## Overview

A single-page React application rendered entirely in the browser. There is **no server component**; data is mocked on the client. React Context is used for cross-cutting UI/session concerns, TanStack React Query owns fetched demo records, and component state owns transient UI state such as filters, drafts, and open dialogs.

## Provider composition

`src/App.tsx` nests providers in this order (outermost → innermost):

1. `ErrorBoundary` — catches render/runtime errors, shows a themed fallback.
2. `QueryClientProvider` — TanStack React Query (retry, `staleTime`, reconnect refetch).
3. `AppProvider` — demo session state, persisted to editable `localStorage` (`isAuthenticated`, `user`). This is not authentication and is not a security boundary.
4. `ResponsiveProvider` — breakpoints and viewport helpers.
5. `PWAProvider` — install/offline hooks around the service worker (`src/utils/pwa.tsx`).
6. `ThemeProvider` — light/dark/system theme; toggles the `dark`/`light` class on `<html>` (`src/context/ThemeContext.tsx`).
7. `GamificationProvider` — XP, level, streak, points (`src/components/gamification/GamificationContext.tsx`; the framer-motion display components live separately in `GamificationProvider.tsx` and are lazy-loaded with the dashboard).
8. `AnalyticsProvider` — rule-based insights derived from sample data (`src/components/analytics/AdvancedAnalytics.tsx`).
9. `BulkActionsProvider` — selection + bulk operations state (`src/components/bulk/BulkActionsContext.tsx`).
10. `Router` → `AppRoutes`, plus a global `Toaster` (sonner).

## Routing & demo-only UI gating

- `src/routing/AppRoutes.tsx` defines routes with `React.lazy` + `Suspense` for code splitting.
- Guard components live in `src/components/routing/ProtectedRoute.tsx`:
  - `ProtectedRoute` — checks the local demo-session flag and optional demo role (`admin` | `teacher` | `student`) to shape the UI; missing session → `/login`, mismatched role → a demo access-denied screen. These checks are browser-editable and do not protect data or authorize requests.
  - `PublicRoute` — redirects users with the local demo-session flag away from `/login`.
- **App shell:** `AppLayout` (`src/layout/AppLayout.tsx`) renders the shell once for protected routes:
  - `TopNavigation` (`src/components/layout/TopNavigation.tsx`) — fixed header (h-16): logo, mobile menu button (opens the sidebar drawer), search, theme toggle, notifications, user menu.
  - `MinimalSidebar` (`src/components/layout/MinimalSidebar.tsx`) — fixed sidebar (`top-16`): persistent and collapsible on desktop; an off-canvas drawer with a backdrop on mobile. Open/close is controlled by `AppLayout` (`isMobileOpen`), opened from the header menu button and closed on navigation or backdrop tap.
  - `main` — content area, offset for the fixed header (`pt-16`) and, on desktop, the fixed sidebar (`lg:pl-16 xl:pl-64`).
- `AuthLayout` (`src/layout/AuthLayout.tsx`) wraps public auth routes.

## Theming

Class-based dark mode, fully described in [docs/THEMING.md](docs/THEMING.md). In short: `ThemeProvider` sets a `dark`/`light` class on `<html>`; `src/styles/index.css` declares `@custom-variant dark (&:where(.dark, .dark *));` so every `dark:` utility responds to that class; design tokens live in `src/styles/design-tokens.css` and the Tailwind color palette in `@theme` in `src/styles/index.css`.

## Data layer

- There is **no HTTP client being called** and **no backend**. All data is mocked on the client.
- The single source of mock data lives in **`src/services/demoData.ts`** — a deterministic data-service exposing an async, fetch-like API (`listStudents`, `getRegister`, `saveRegister`, `listSubjects`, `listTerms`, `listHolidays`, `listUsers`, `listAlerts`, `listTimetable`, CRUD methods, `correctAttendance`, etc.). Supported mutations are mirrored to IndexedDB through the shared repository interface. Synchronous UI summaries use detached, read-only snapshots from `getDemoDataSnapshot`; mutable store arrays are not exported.
- **Startup ordering:** `src/main.tsx` shows an accessible startup status while awaiting IndexedDB initialization and hydration, then mounts React so initial routes cannot read seed data before persisted data is loaded. Initialization/hydration failures are shown in a persistent storage warning with an in-app retry; failed writes are also reported while the in-memory demo remains usable.
- Pure, framework-free helpers in **`src/services/queryUtils.ts`** (`filterStudents`, `sortStudents`, `paginate`, `summarizeAttendance`, `buildCsv`, `summarizeByClass`, `filterByDateRange`) and **`src/services/validation.ts`** (ISO date/term/schedule-conflict validation) are shared across pages and unit-tested so business logic is never duplicated.
- Query keys and shared React Query behavior live in **`src/hooks/useDemoData.ts`**. Migrated record pages use query cache for loading/error/data state, the shared `QueryErrorState` retry action for failed reads, and a shared mutation hook for successful-write invalidation; page filters, form drafts, and dialog state remain local. The dashboard retains custom polling/staleness settings while using the shared key registry.
- Reads and writes still use the local async `demoData` service; successful mutations invalidate affected cache prefixes, while service-level `{ ok: false }` results leave cached data intact. This is browser-local demo state, not remote server state.

To swap in a real backend later: replace `demoData` methods with `fetch`/client calls behind the same interface (see [docs/ROADMAP.md](docs/ROADMAP.md)).

## Styling

- Tailwind CSS v4 via `@tailwindcss/postcss`.
- The Tailwind configuration lives in CSS: `@import 'tailwindcss';`, a `@custom-variant dark`, and an `@theme` block defining the color palette (`primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `info`, `surface`, `dark`) in `src/styles/index.css`.
- `src/styles/design-tokens.css` adds semantic CSS variables (`--bg-*`, `--text-*`, `--surface-*`, `--border-*`) and global transitions.
- Reusable component styles are implemented inline with Tailwind utilities (with paired `dark:` classes) inside the components themselves; the old `src/styles/ComponentStyles.module.css` was removed in the 2026-10-11 cleanup.
- The JS `tailwind.config.js` is **not present** (Tailwind v4 doesn’t load it without an `@config` directive); the Tailwind config lives entirely in the `@theme` block of `src/styles/index.css`.

## Build & tooling

- `vite.config.ts` — Vite + React plugin + `vite-plugin-pwa` (Workbox service worker + manifest). Sourcemaps are **disabled** (`build.sourcemap: false`).
- `tsconfig.json` (used by `tsc -b`) and `tsconfig.node.json` enable strict checking, unused-symbol checks, fallthrough checks, `noImplicitReturns`, and unchecked side-effect import checks.
- ESLint flat config enforces a zero-warning policy (`npm run lint`).

## Notable design decisions

- **Single app shell.** `AppLayout` (TopNavigation + MinimalSidebar) is the one navigation system; other historical navigation components are unused.
- **Synchronous demo-session init.** The local demo flag is read from `localStorage` during `useState` initialization for consistent UI routing; it does not authenticate the user.
- **CSS-variable-driven token surfaces** paired with class-based dark mode for consistent theming without duplicating color scales.

See [docs/DEBT.md](docs/DEBT.md) for remaining incremental TypeScript hardening and test-coverage work.
