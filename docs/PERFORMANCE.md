# Performance & Accessibility Baseline

> Measured on this machine with the project’s own tooling (Vite build API for bundle attribution; Playwright + axe-core for runtime accessibility). No Lighthouse scores or WCAG conformance is claimed — only the concrete numbers below.

## Reproduce

```bash
npm run build            # production build to dist/
npm run analyze:bundle   # per-chunk transfer/source sizes + top contributors (Vite build API)
npm run e2e              # includes Playwright + axe-core scans (login, dashboard light+dark, students, classes, alerts, settings, profile, teachers, attendance, notifications, analytics, reports, subjects, timetable, users, academics + open notifications menu)
```

## Production bundle (measured, transfer sizes pre‑gzip)

Aggregated from `npm run analyze:bundle`. Two states measured:

| | Before this session | After entry optimization |
| --- | --- | --- |
| Entry `index-*.js` | ≈382 KB | **≈277 KB** |
| framer-motion location | entry chunk (~323 KB source) | **lazy `proxy-*.js` (~111 KB transfer)**, loaded on demand |

- **Entry optimization:** Framer Motion was pulled into the entry by three eagerly-imported modules (`AppRoutes`, `GamificationProvider`, `BulkActions` — all used `motion`). The providers were split into framer-free modules (`GamificationContext.tsx`, `BulkActionsContext.tsx`), the router loader/page wrapper use CSS keyframe classes, and the login card uses a CSS fade. Verified: `index` no longer contains framer-motion/motion-dom; the **public `/login` route is now framer-free (6 KB chunk)**. **Measured entry reduction ≈ 382 KB → ≈277 KB transfer (~27%).**
- **chart.js (~421 KB source) stays isolated in the lazy `DashboardPage` chunk** (≈221 KB). Secondary routes 2–12 KB. Removed a broken `manualChunks` config (empty `vendor` chunk/warning); Rollup default splitting is used.

### Lighthouse (measured, mobile emulation + simulated throttling, production build via `vite preview`)
Run against the public route `/login` (the authenticated routes require a localStorage demo session that Lighthouse can’t seed):

- **Performance 89**, **Accessibility 88**
- **LCP 2509 ms**, **CLS 0.00**, **TBT 0 ms**, FCP 2509 ms, Speed Index 5802
- **Transfer (total byte weight) ≈ 110 KB**
- **INP: not available from Lighthouse** (a field metric). No dashboard route measured (auth-gated).
- These are lab numbers under simulated throttling on this machine; no expected lab score is claimed.

### Recommendations (not applied — benefit / risk noted)
1. **framer-motion remains route-loaded** (proxy chunk ~111 KB) since authenticated pages animate; further reduction would need `LazyMotion`. Not pursued now to avoid regression risk.
2. **Idle route prefetch** (evaluated, **not applied**): no `modulepreload` hints are emitted (measured 0), but login is now framer-free (~110 KB transfer, lab LCP 2.5 s). Prefetching authenticated chunks on idle would add downloads before navigation and could regress the login experience — deferred unless route-transition latency becomes a problem.
3. **chart.js** already route-split; left as-is.

## Runtime accessibility (axe-core)

`npm run e2e` runs axe on `/login`, `/dashboard` (light + dark), `/students`, `/classes`, `/alerts`, `/settings`, `/profile`, `/teachers`, `/attendance`, `/notifications`, `/analytics`, `/reports`, `/subjects`, `/timetable`, `/users`, and `/academics`, plus an open notifications menu. Scans run at **reduced motion** with a settle delay (so staggered opacity/color transitions are not measured mid-fade), and `color-contrast` **is enforced**.

**Result: critical = 0, serious = 0, color-contrast = 0 on every scanned page** (measured in both the working directory and an isolated `npm ci` + `CI=1` run). Per-scan counts are logged in CI and written to `test-results/axe-*.json`.
### Contrast remediation (this pass)
Analysis showed the failures were mostly **animation artifacts** (Framer Motion opacity fades captured mid-`opacity`), plus a few real, shared token issues. Fixed at the palette level (light theme only; dark variants and branding unchanged):
- Secondary text `text-gray-500 dark:text-gray-400` → `text-gray-600 dark:text-gray-400` and `text-slate-500 dark:text-slate-400` → `text-slate-600 dark:text-slate-400` (16 files) — the earlier borderline cases were slate/gray‑500 on tinted surfaces.
- Solid `bg-primary-500 text-white` buttons → `bg-primary-600 text-white` (white on primary‑500 = 3.67:1; primary‑600 = 5.17:1). Gradients (which axe can’t measure and which render acceptably) were left intact as branding.
- Dashboard KPI trend color now `text-success-700 dark:text-success-400` / `text-danger-700 dark:text-danger-400` (success‑700 on dark was 3.23:1).
- Scan methodology fixed: emulate `prefers-reduced-motion` + 1200 ms settle so contrast is measured on final colors.

### Remaining (2026-10-12: all resolved)
The earlier minor/moderate axe items were fixed: `heading-order` (demoted the global header `<h1>` to a `<span>` and leveled page/section headings), login `region`/`landmark-one-main` (added a `<main>` in AuthLayout), and `aria-allowed-role` on the sidebar landmark (removed the menubar/menuitem roles; `<aside role="navigation">` → a plain `<nav>` landmark with `aria-current`). **axe now reports 0 violations of any impact across all scanned pages.** WCAG conformance is still only claimed for the scanned pages/aspects — other pages and cognitive criteria are not asserted.

### Defects fixed (this pass)
- `button-name` ×3, `label` (select-all), `select-name` ×3 — labeled the corresponding controls.
- All critical structural violations now 0 across scanned routes.
