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
- **Env access fixed** — `constants/index.ts` now uses `import.meta.env.VITE_API_URL` (typed in `src/vite-env.d.ts`) instead of `process.env`.

- **Accessibility & CI hardening (2026-10-11):** added `eslint-plugin-jsx-a11y` (recommended ruleset enforced via `--max-warnings 0`, 15 issues fixed); implemented mobile-drawer Escape/focus-trap/focus-restore; added an accessible attendance `progressbar`; labeled login/search/profile controls; added CI `permissions: contents: read` + `concurrency`; extracted a tested pure `buildActiveFilterChips` helper.

## 🔴 Open — duplication (consolidation, low urgency)

- **Two constants modules (both unused):** `constants/index.ts` vs `utils/constants.ts`. Neither is imported by any source file. Consolidate or remove.
- **Dead toast system (removed 2026-10-17):** `DashboardPage` now uses sonner (`import { toast } from 'sonner'`) like every other page. The unused `toast-functions.ts` / `toast.tsx` / `ToastContainer.tsx` / `hooks/useToast.ts` stack can now be deleted without affecting any consumer.
- **Orphaned files:** `src/utils/sampleData.ts` (randomized generator, unused) and `src/styles/modern-design-tokens.css` (never imported). Remove or wire.

## 🟠 Open — config / type rigor

- **Stricter `tsc` options not applied.** The effective `tsconfig.json` keeps `noUnusedLocals: false`, so unused symbols are only caught by ESLint. The stricter flags could be enabled if desired.

## 🟢 Ongoing

- **Test coverage breadth** — the current suite covers core behavior; expand as features stabilize. E2E requires a one-time browser download (`npm run e2e:install`).
- **Accessibility:** runtime axe (Playwright, reduced motion + settle) covers `/login`, `/dashboard` (light + dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, `/teachers`, `/attendance`, `/notifications`, `/analytics`, `/reports`, `/subjects`, `/timetable`, `/users`, and `/academics`, plus the open notifications menu — **0 axe violations of any impact** (critical/serious/contrast remediated; `heading-order`, login `region`/`landmark-one-main`, and the `aria-allowed-role` menubar/`aside` landmark resolved in the 2026-10-12 pass). **WCAG conformance is still not claimed** for un-scanned pages/aspects. `eslint-plugin-jsx-a11y` remains enforced at `--max-warnings 0`.
- **Performance (remaining):** the entry is optimized — framer-motion moved out of the shell into a lazy `proxy` chunk (entry ≈382 KB → ≈277 KB transfer) and `/login` is framer-free. Remaining: framer-motion still loads on authenticated pages, and there is no idle route prefetch. The `color-contrast` palette pass has been completed and is now enforced. Measured Lighthouse (`/login`, mobile): Perf 89, A11y 88, LCP 2509 ms, CLS 0.00, TBT 0 ms, transfer ≈110 KB; INP not available from Lighthouse.
- **Doc accuracy** — keep README/docs in sync with every behavior change.
