# Known issues & cleanup backlog

A candid, running list of debt and inconsistencies. Items are marked **Resolved** once done and kept for history.

## ✅ Resolved

- **Dead code / unused deps (2026-10-11 cleanup):** removed `ModernNavigation`/`ModernDashboard`/`ModernThemeToggle`/`ModernCard`/`ResponsiveComponents`, the orphan theme provider (+ `theme-utils`, `types/theme`), `utils/pwa-utils`, the unused Zustand `store/*`, dead `src/index.css`/`App.css`, and unused deps (6× `@radix-ui/*`, `react-window`, `react-virtualized-auto-sizer`, `jspdf`, `next-themes`, `cmdk`, `zustand`, `@types/react-window`, stray `@types/react-router-dom@5`). Aligned `@types/react`/`react-dom` to v18.
- **Config inconsistencies (2026-10-11):** consolidated to `vite.config.ts` (removed `.js`/`.d.ts`), removed unused `tailwind.config.*` and orphan `tsconfig.app.json`; set `tsconfig.node.json` `outDir: node_modules/.tmp` so `tsc -b` no longer emits config JS beside the config.
- **Code-review follow-up (2026-10-11):** inlined Tailwind in `ThemeToggle`/`ToastContainer`/`LoadingStates` and deleted the broken `ComponentStyles.module.css`; consolidated the PWA to the single plugin-generated manifest; removed unused `--color-accent-*`/`--color-info*`/`--color-dark-*` token scales; deleted the dead `src/types/design-tokens.ts`.
- **Automated quality gates (2026-10-11):** added **Vitest + React Testing Library** (19 tests: theme switching, routing guards, shared utilities) and a **Playwright** smoke suite (login route, mobile drawer navigation) with `.github/workflows/ci.yml` (lint → typecheck → tests → build → e2e). Added `test`, `typecheck`, and `e2e` scripts and a `.npmrc` (`legacy-peer-deps`) for reliable CI installs.
- **Production sourcemaps disabled** (`vite.config.ts` → `build.sourcemap: false`); no app `.map` files are emitted.
- **React Router v6 future flags enabled** on `<Router>` (`v7_startTransition`, `v7_relativeSplatPath`) to remove navigation warnings.
- **Debug logging removed** — deleted `console.log/debug` from `TopNavigation`, `DashboardPage`, and `constants/bulkActions`. The 5 remaining `console.error` calls (error boundary, bulk actions, gamification, PWA install) are intentional real-error logging and were kept.
- **Env access fixed before cleanup** — the unused `constants/index.ts` was migrated to typed `import.meta.env` access, then removed after confirming it had no consumers.
- **Accessibility & CI hardening (2026-10-11):** added `eslint-plugin-jsx-a11y` (recommended ruleset enforced via `--max-warnings 0`, 15 issues fixed); implemented mobile-drawer Escape/focus-trap/focus-restore; added an accessible attendance `progressbar`; labeled login/search/profile controls; added CI `permissions: contents: read` + `concurrency`; extracted a tested pure `buildActiveFilterChips` helper.
- **Phase 1 stabilization (2026-11-29):** fixed `/reports` mobile overflow, repaired responsive Playwright selectors, centralized role-aware navigation and route guards, replaced the hardcoded sidebar identity with AppContext identity, and removed the unsupported Remember Me checkbox.
- **Dead modules and direct dependencies removed:** deleted unused constants/sample-data modules, the unmounted custom toast stack, the unreferenced utility barrel and its tests, and the unimported modern design-token stylesheet. Removed unused direct dependencies; Workbox remains available transitively through `vite-plugin-pwa`. Kept `@testing-library/dom` because `@testing-library/jest-dom` requires it in the Vitest setup.
- **TypeScript checks tightened:** `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noImplicitReturns`, and `noUncheckedSideEffectImports` are enabled for the app and Vite config projects.

## 🟠 Open — config / type rigor

- **Further incremental TypeScript hardening:** consider `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` after reviewing/fixing their diagnostics in focused batches. Test files are still excluded from the production `tsc -b` project and rely on Vitest/ESLint checks.

## 🟢 Ongoing

- **Test coverage breadth** — the current suite covers core behavior: **100 Vitest tests pass** and the Playwright suite covers IndexedDB persistence, role-aware navigation, responsive layouts, accessibility, report workflows, intervention workflows, avatar storage, and timetable views. Expand coverage as features stabilize. E2E requires a one-time browser download (`npm run e2e:install`).
- **Accessibility:** runtime axe (Playwright, reduced motion + settle) covers `/login`, `/dashboard` (light + dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, `/teachers`, `/attendance`, `/notifications`, `/analytics`, `/reports`, `/subjects`, `/timetable`, `/users`, and `/academics`, plus the open notifications menu — **0 axe violations of any impact** (critical/serious/contrast remediated; `heading-order`, login `region`/`landmark-one-main`, and the `aria-allowed-role` menubar/`aside` landmark resolved in the 2026-10-12 pass). **WCAG conformance is still not claimed** for un-scanned pages/aspects. `eslint-plugin-jsx-a11y` remains enforced at `--max-warnings 0`.
- **Performance (remaining):** Framer Motion remains outside the entry in a lazy `proxy` chunk and `/login` is framer-free. The current entry is 328 KB raw / 100 KB gzip, within the enforced budget. Further reduction would target the signed-in route bundle; there is no idle route prefetch. The `color-contrast` palette pass has been completed and is now enforced. Measured Lighthouse (`/login`, mobile): Perf 89, A11y 88, LCP 2509 ms, CLS 0.00, TBT 0 ms, transfer ≈110 KB; INP not available from Lighthouse.
- **Doc accuracy** — keep README/docs in sync with every behavior change.
