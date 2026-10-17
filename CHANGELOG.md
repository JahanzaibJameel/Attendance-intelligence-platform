# Changelog

All notable changes to this project are documented here. The format is based on **Keep a Changelog**, and the project aspires to **Semantic Versioning**.

## [Unreleased]

### Attendance metric definitions & integration tests (2026-10-13)
- Documented a single source of truth for the register-derived rate in `src/services/queryUtils.ts` (`summarizeAttendance`): rate = **(present + late) / (present + absent + late)**, i.e. **excused absences are excluded from the denominator** (not penalized) while still counted in `marked`; empty/all-excused → `0`.
- Relabeled metrics so the two bases are no longer confused: Analytics KPI is now **“Today’s attendance rate”** (register-derived) vs the Dashboard KPI **“Average across students (term)”** (student-period). Reports class summary already uses the same term-average basis as the Dashboard.
- Added regression tests: excused/missing/all-excused handling, reports↔dashboard agreement on the term-average basis, and one-record-per-student-per-day (no double-counting). **Total: 79 unit tests.** Full pipeline re-verified (working dir + isolated `npm ci`, `CI=1`).

### Dashboard integration + Subject & Timetable CRUD (2026-10-12)
- **Dashboard now derives from shared data** — `fetchDashboardStats`, `fetchRecentActivity`, `fetchRiskAlerts`, and `fetchChartData` in `DashboardPage.tsx` were replaced with derivations from `demoData`/`queryUtils` (total students, average attendance, at-risk count from `allStudents`; 7-day register-rate trend; recent corrections + risk activity; risk table from derived alerts). KPI tiles no longer show fabricated monthly-change numbers, and the previously-dead "View Details" row action now navigates to the student. Loaded/empty/zero-record handling preserved.
- **Subject CRUD** (`/subjects`): create/edit/delete with required-field/trim/duplicate validation, class/teacher validation, reference-aware delete (blocked while used by the timetable), and an accessible delete confirmation.
- **Timetable CRUD** (`/timetable`): create/edit/delete using the `TimetableEntry` model + `findScheduleConflict` (same teacher/class, same day, overlapping time); rejects zero-length/invalid ranges; adjacent non-overlapping lessons allowed; editing excludes the record itself; URL-synced class/teacher selection preserved.
- **Data-service:** added a canonical `timetable` store and subject/timetable CRUD methods; `subjects`/`timetable` reads now share one source (session-only).
- **Tests:** data-service unit tests for subject/timetable CRUD, duplicates, references, time-order, conflicts (incl. adjacent + edit-excludes-self) (**76 unit tests**), and E2E for subject create + duplicate rejection, timetable conflict/adjacency, and dashboard↔students consistency (**39 E2E**). axe scans still report **0 critical/serious/color-contrast** across 18 scenarios. Verified locally and via isolated `npm ci` (`CI=1`): lint 0, typecheck 0, 76 tests, build ✓, 39 E2E.
- **Remaining (documented in docs/FEATURES.md):** unify the student-period attendance average vs register-derived rate behind one definition; optional `localStorage` persistence for academic records; alert intervention notes/tasks.

### Users & Roles, Academic Administration & Attendance Corrections (2026-10-12)
- **Pure validation module** (`src/services/validation.ts`): ISO-date/term validation, date-ordering, duplicate/overlap detection, schedule-conflict detection (same teacher or class, same day), and user-field validation — shared across screens and unit-tested.
- **Users & Roles** (`/users`, admin-only): directory with search + role/status filters, validated edit (name/email) plus demo role/status; the current session user's own role/status is locked to prevent lockout. Route access is role-aware and matches direct-URL navigation (E2E asserts a student is denied `/users`).
- **Academic Administration** (`/academics`, admin-only): academic terms and holidays create/edit/delete with validation (required fields, date ordering, duplicate names, overlapping terms) and reference-aware delete; demo session only.
- **Attendance corrections** (`/attendance`): per-student correction (validated status + reason) with a client-side **demo audit entry** (previous/new status, timestamp, reason) that propagates to the register, Analytics and Reports; invalid status/student handled with feedback.
- **Data-service**: extended `demoData.ts` with `updateUser`, term/holiday CRUD, and `correctAttendance` + `listCorrections` (session-only stores). `settingsStore` keys unchanged.
- **Tests:** validation unit tests, data-service CRUD + correction-propagation unit tests (**74 unit tests**), and E2E for user role change, academic term validation, attendance correction, and role-aware access denial (**36 E2E**); axe scans extended to `/users` and `/academics` — still **0 violations**. Verified locally and via isolated `npm ci` (lint/tsc/tests/build/e2e green).
- **Still deferred (documented in docs/FEATURES.md):** dashboard mock tiles → shared derived metrics; subject/timetable create-edit CRUD UI.

### Interactive Alerts, functional Settings & editable Profile (2026-10-12)
- **Alerts** is now interactive against derived student-risk data: severity/status filters, search, expandable detail (student, class, attendance, risk, last seen) with a link to the student, and **acknowledge / dismiss / reactivate** transitions stored in the demo session (`demoData.setAlertStatus` / `setAllAlertsStatus`). "Acknowledge all" added.
- **Settings** is functional with **local persistence** (`src/utils/settingsStore.ts`): notification toggles + language/date format, Save / Cancel / Reset-to-defaults, restored after reload, with safe fallback on malformed/missing storage.
- **Profile** is editable with validation (name/email/phone), Save/Cancel/Reset, **local persistence** + reload restore; role/account fields are read-only and labelled demo (no real account/security claims).
- Removed dead decorative UI (previous static settings rows and profile preference selects); theme remains managed by the header toggle, not duplicated.
- **Tests:** added `settingsStore` validation/persistence tests (incl. malformed storage) and console `demoData` alert-status transition tests (**66 unit tests**), plus E2E for settings persistence across reload and alerts acknowledge (**30 E2E**). axe unchanged — **0 violations**. Verified locally and via isolated `npm ci` (lint/tsc/tests/build/e2e green).
- **Still deferred (documented in docs/FEATURES.md):** users/role management, editable academic terms/holidays, subject/timetable create-edit, attendance corrections.

### Analytics, Reports, Subjects & Timetable (2026-10-12)
- **Data-service extended** (`src/services/demoData.ts`, `queryUtils.ts`): subjects, terms, holidays, users, derived (risk) alerts, timetable, and report builders (daily / class-summary / student-history). Added pure `buildCsv` (RFC 4180), `summarizeByClass`, `filterByDateRange`.
- **Analytics** is now derived from the same register data (rate, status breakdown, 7-day trend, per-class performance) with class + date filters and empty states — no fabricated chart numbers.
- **Reports** is now functional: report type (class summary / daily / student history), filters, sorted + paginated preview, empty/invalid handling, and **CSV download** (`src/utils/csv.ts`).
- **New pages:** `/subjects` (directory + search) and `/timetable` (weekly by class or teacher, URL-synced). Both added to the sidebar; admin/teacher guarded.
- **Tests:** added CSV/summarise/range unit tests + data-service report tests (**58 unit tests**), 4 workflow E2E (CSV export, subjects, timetable, derived analytics), and axe scans extended to analytics/reports/subjects/timetable (**28 E2E**, still **0 axe violations**). Verified locally and via isolated `npm ci` (lint/tsc/tests/build/e2e green).
- **Still deferred (documented in docs/FEATURES.md):** Alerts interactivity, Settings/Profile editing + persistence, user/roles management, editable academic terms/holidays, timetable/subject editing.

### New pages, workflows & data-service (2026-10-12)
- **Frontend data-service** (`src/services/demoData.ts` + pure `queryUtils.ts`): deterministic in-memory dataset behind an async (fetch-like) API (`listStudents/{getStudent/listTeachers/getTeacher/getRegister/saveRegister/listNotifications/...}`) — no backend, resets on reload. Replaces per-page mock logic.
- **New pages** (routes + sidebar + role guards matching existing patterns): **Teachers** directory + **TeacherDetail**, **Attendance Register** (pick class/date, mark Present/Absent/Late/Excused, mark-all, save), and **Notifications** center (mark read / mark all / clear). Added to the sidebar navigation.
- **Students directory** is now functional: search (name/roll/email), class/risk/status filters, sorting, pagination, `View`→detail, wired to the data-service (with loading skeleton + empty state). Header search navigates to `/students?q=`.
- **Cross-links:** Classes “View Details”/“Mark Attendance” → `/attendance`; Dashboard “Mark Attendance” → `/attendance`; TeacherDetail classes → `/attendance?class=`; TopNav notifications → `/notifications`.
- **Fixed a real bug:** `filterStudents` was missing the `classId !== 'all'` guard, so the default filter excluded every student (empty directory). Added a regression test.
- **Tests:** +6 data-service tests + a default-query regression test (**53 unit tests**), +4 workflow E2E, and axe scans extended to `/teachers`, `/attendance`, `/notifications` (**20 E2E total**, still **0 axe violations**). Verified locally and via isolated `npm ci` (lint/typecheck/tests/build/e2e all green).
- **Docs:** added [docs/FEATURES.md](docs/FEATURES.md) (route inventory, workflows, demo-only limits, deferred work).

### Accessibility: resolve remaining axe findings (2026-10-12)
- **Menubar/landmark role:** removed the sidebar `role="menubar"`/`role="menuitem"` menu pattern and changed `<aside role="navigation">` to a plain `<nav>` landmark with `aria-current` (fixes `aria-allowed-role`). Updated the E2E drawer locator to `role="link"`.
- **Heading hierarchy:** demoted the global header `<h1>` (brand) to a `<span>`; lifted KPI/stat card labels `<h3>`→`<h2>` on Students/Classes/Alerts/Reports, settings section `<h3>`→`<h2>` + items `<h4>`→`<h3>`, and the search/notifications `<h3>`→`<h2>` (fixes `heading-order`).
- **Login landmarks:** wrapped the AuthLayout content in `<main>` (fixes `region` + `landmark-one-main`).
- **Result:** axe reports **0 violations of any impact** across `/login`, `/dashboard` (light+dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, and the open notifications menu. Verified locally and in an isolated `npm ci` (`CI=1`): lint 0, typecheck 0, 39 tests, build ✓, 13 E2E. (In the isolated sandbox, the default parallel Vitest fork-pool hit a worker-spawn flake; re-running with `--no-file-parallelism` passed 39/39 — the working-directory default run is 39/39.) WCAG conformance is still not claimed for un-scanned pages/aspects.

### Color-contrast remediation (2026-10-12)
- axe scans run at **reduced motion + settle**, so staggered opacity transitions are not measured mid-fade (the prior "failures" on students/settings/alerts were mostly animation artifacts).
- Palette fixes (light only; dark/branding kept): secondary text `text-gray/slate-500 ← -600` (16 files), solid `bg-primary-500 text-white` buttons → `bg-primary-600 text-white`, and KPI trend color given `dark:text-success/danger-400` variants.
- **color-contrast is now enforced and passes**: critical 0 / serious 0 / contrast 0 across `/login`, `/dashboard` (light+dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, and open notifications — verified locally and in an isolated `npm ci` (`CI=1`). Remaining minor/moderate (heading-order; login region/landmark; menubar aria role) are unenforced. WCAG conformance still not claimed.
- Idle route prefetch evaluated but **not applied** (login is framer-free; prefetch would add pre-navigation downloads).

### Entry-bundle optimization, expanded accessibility & Lighthouse (2026-10-11)
- **Entry optimization (measured):** Framer Motion was pulled into the entry by three eager modules (`AppRoutes`, `GamificationProvider`, `BulkActions`). Split the providers into framer-free modules (`GamificationContext.tsx`, `BulkActionsContext.tsx`, the old `BulkActions.tsx` was unused and removed); the router loader/page wrapper and login card now use CSS keyframe animations. **Entry chunk ≈382 KB → ≈277 KB transfer**; framer-motion moved to a lazy `proxy` chunk; **`/login` is framer-free**. Reproduce with `npm run analyze:bundle`.
- **Expanded accessibility coverage:** axe-core (`e2e/accessibility.spec.ts`) now scans `/login`, `/dashboard` (light + dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, and an open notifications menu. **Fixed all critical defects** (labeled icon buttons, select-all checkbox, teacher/type/status selects, avatar button). **critical = 0 and non-contrast serious = 0 on every scanned page.** `color-contrast` is a measured systemic backlog and is intentionally not enforced (documented), so no WCAG compliance is claimed.
- **Lighthouse (mobile, production build via preview):** `/login` — **Perf 89, A11y 88, LCP 2509 ms, CLS 0.00, TBT 0 ms, transfer ≈110 KB**. INP is a field metric and is not reported by Lighthouse; the auth-gated dashboard could not be measured.
- **Docs:** added `docs/PERFORMANCE.md`; updated `DEBT.md`, `README.md`.

### Runtime accessibility & bundle baseline (2026-10-11)
- **axe-core runtime scans:** added `@axe-core/playwright` and `e2e/accessibility.spec.ts` scanning `/login` and the authenticated `/dashboard`, failing on critical/serious only. **Result: 0 critical / 0 serious on both** (2 minor on login, 1 moderate on dashboard remain).
- **Fixed verified defects:** notifications button `aria-label`/`aria-haspopup`/`aria-expanded`; chart time-range `select` name; KPI trend text `*-600`→`*-700`; TopNav logo `bg-primary-600` for contrast; chart canvas wrapped in a named `role="img"` (canvas `aria-hidden`); Recent Activity feed made keyboard-reachable (`role="log"` + `tabIndex`, one documented eslint-disable).
- **Bundle:** added `scripts/analyze-bundle.mjs` (`npm run analyze:bundle`, uses Vite’s build API — no new runtime dep) and measured the baseline; removed a broken `manualChunks` config that produced an empty `vendor` chunk (warning gone). Documented in `docs/PERFORMANCE.md`.

### Accessibility & CI hardening (2026-10-11)
- **eslint-plugin-jsx-a11y** added (v6, ESLint 9 flat config) and **full recommended ruleset enforced** with `--max-warnings 0`; audited and fixed all 15 pre-existing violations (14 `label-has-associated-control`, 1 `no-noninteractive-element-to-interactive-role`) rather than suppressing.
- **Mobile drawer a11y:** Escape-to-close, focus trap while open, and focus restoration to the invoking control; sidebar menu container changed `<nav role="menubar">` → `<div role="menubar">` (landmark still the `<aside role="navigation">`). Responsive behavior and navigation preserved.
- **Accessible status:** dashboard attendance bar now `role="progressbar"` with `aria-valuenow/min/max` + `aria-valuetext`; login password toggle and search/profile controls given accessible names/associations.
- **CI:** added least-privilege `permissions: contents: read` and a `concurrency` group (per workflow+ref, `cancel-in-progress`) so superseded runs are cancelled without affecting other workflows. YAML validated with `js-yaml`.
- **Dashboard testability:** extracted a pure `buildActiveFilterChips(filters)` helper from `AdvancedSearch`’s `FilterSummary` (behavior unchanged) with tests. (Dashboard KPI cards and chart data remain static mock constants with no derivation seam — noted, not refactored, to preserve visible output.)
- **Tests added:** `MinimalSidebar` drawer keyboard (focus-in/Escape/focus-restore + Tab trap), `filterUtils` edge cases, login accessibility already covered, and an attendance `progressbar` e2e assertion. Vitest total is now **39**.

### QA verification & hardening (2026-10-11)
- **Clean-install reproducibility validated** in an isolated copy: fresh `npm ci` (committed lockfile + `.npmrc`) → `lint`, `typecheck`, **30 Vitest tests**, `build`, and **4 Playwright tests** all pass.
- **Added focused tests:** `dateUtils`, `ErrorBoundary` (fallback + normal render), theme persistence-on-load, and `LoginPage` accessible-markup. Vitest total is now **30**.
- **Fixed a11y defect:** the login show/hide-password button had no accessible name — added `aria-label`/`aria-pressed`/`title`.
- **vite-plugin-pwa peer:** `0.20.5` caps Vite ≤5 while the app is on Vite 6; `2.0.0` supports Vite 6. Kept at `0.20.5` + `legacy-peer-deps` (runtime-stable); upgrade tracked as a follow-up with regression checks.

### Added
- **Documentation set rewritten to reflect the real state of the project** (modern 2026 docs):
  - `README.md` — honest overview, real features/stack, known limitations, links.
  - `ARCHITECTURE.md` — providers, routing, app shell, theming, data layer, build.
  - `CONTRIBUTING.md` — workflow, PR checklist, code style, testing guidance.
  - `docs/THEMING.md`, `docs/RESPONSIVE.md`, `docs/ROADMAP.md`, `docs/DEBT.md`.
  - `SECURITY.md` — security posture + reporting.
  - `.env.example` — documented (currently optional) environment variables.

### Fixed
- **Responsiveness across all screens** — added mobile-first breakpoints to every page and the loading skeletons; verified zero horizontal overflow from 320px→1440px.
- **App shell / navigation** — removed a duplicate, overlapping fixed header; `AppLayout` is now the single shell with correct offsets (`pt-16`, `lg:pl-16 xl:pl-64`); fixed the sidebar width class bug; implemented a working mobile off-canvas drawer with close-on-navigate.
- **Deep links / page refresh** — auth state is now initialized synchronously from `localStorage`, fixing a redirect race that bounced protected routes to the dashboard on full reload.
- **Dark / light theming** — wired class-based dark mode with `@custom-variant dark` so the toggle controls `dark:` utilities; removed conflicting color tokens; consolidated the theme system to a single provider; fixed initial `system` theme resolution; removed a CSS file that forced light-on-dark surfaces (white tables/cards/sidebars). Theme toggle and persistence verified end-to-end.

### Removed
- Duplicate `dark-mode.css` stylesheet (redundant and harmful in dark mode).
- Redundant global `ModernNavigation` rendering (superseded by the app shell).
- **Dead source files (never imported):** `ModernDashboard.tsx`, `ModernNavigation.tsx`, `ModernThemeToggle.tsx`, `ModernCard.tsx`, `ResponsiveComponents.tsx`, the orphan theme provider (`components/theme/ThemeProvider.tsx` + `utils/theme-utils.ts` + `types/theme.ts`), `utils/pwa-utils.ts`, and the unused Zustand `store/*` layer.
- **Dead stylesheets/configs:** `src/index.css`, `App.css`, `vite.config.js` + `.d.ts`, `tailwind.config.js` + `tailwind.config.new.js`, and the orphan `tsconfig.app.json`.
- **Unused dependencies** (verified zero references): all six `@radix-ui/*` packages, `react-window`, `react-virtualized-auto-sizer`, `jspdf`, `next-themes`, `cmdk`, `zustand`, `@types/react-window`, and the stray `@types/react-router-dom@5` — 82 packages pruned from `node_modules`/lockfile.

### Changed
- Vite config consolidated to `vite.config.ts` (canonical).
- `@types/react` and `@types/react-dom` aligned to v18 to match the React 18 runtime (removes the v19/18 mismatch).
- `package.json` now lists only dependencies that are actually imported.

### Notes (resolved in follow-up fixes below)
- The items below were initially observed as remaining but were **subsequently fixed** in the "Added — automated quality gates & CI" and "Fixed — remaining review debt" sections of this same entry:
  - Production sourcemaps: **disabled** in `vite.config.ts` (`build.sourcemap: false`).
  - React Router v6 future flags: **enabled** (`v7_startTransition`, `v7_relativeSplatPath`).
  - `constants/index.ts` env access: **fixed** to typed `import.meta.env.VITE_API_URL`.
- `console.*` logging: only intentional `console.error` calls remain (error boundary, bulk actions, gamification, PWA install).

### Added — automated quality gates & CI (2026-10-11)
- **Vitest + React Testing Library** with 19 unit/component tests covering theme switching (`ThemeToggle`), routing guards (`ProtectedRoute`/`PublicRoute`), and shared utilities (`utils/index`, `validators`). Shared setup at `src/test/setup.ts` (matchMedia + in-memory localStorage).
- **Playwright** smoke suite (`e2e/`): public login route render + mobile-viewport overflow check, and authenticated shell/mobile-drawer navigation.
- **GitHub Actions** CI (`.github/workflows/ci.yml`): lint → typecheck (`tsc -b`) → tests → production build → Playwright e2e. Added `test`, `test:watch`, `typecheck`, `e2e`, and `e2e:install` scripts; `.npmrc` with `legacy-peer-deps` for reliable installs.
- Test files are excluded from the production `tsc -b` build (see `tsconfig.json`).

### Fixed — remaining review debt (2026-10-11)
- **Production sourcemaps disabled** (`vite.config.ts`).
- **React Router v6 future flags** (`v7_startTransition`, `v7_relativeSplatPath`) enabled to remove navigation warnings.
- **Debug logging removed** from `TopNavigation`, `DashboardPage`, and `constants/bulkActions` (intentional `console.error` retained).
- **Env access**: `constants/index.ts` now uses typed `import.meta.env.VITE_API_URL` (added to `src/vite-env.d.ts`) instead of `process.env`.

### Fixed — code-review follow-up (2026-10-11)
- **Deploy blocker:** removed the dependency on the untracked `ComponentStyles.module.css` by inlining Tailwind utilities in `ThemeToggle`, `ToastContainer`, and `LoadingStates`; deleted the module (shared `--space-*` was undefined and `.dark …` rules were CSS-module-hashed/unreachable).
- **Build hygiene:** `tsconfig.node.json` now sets `outDir: node_modules/.tmp`, so `tsc -b` no longer emits `vite.config.js`/`.d.ts` beside `vite.config.ts` (Vite was loading the emitted `.js` over the `.ts`).
- **PWA:** consolidated to the single plugin-generated manifest — removed the static `<link rel="manifest">` in `index.html` and the redundant `public/manifest.json`.
- **Bundle/dup:** removed unused `--color-accent-*`, `--color-info*`, and `--color-dark-*` token scales from `index.css`; deleted the dead `src/types/design-tokens.ts`.
