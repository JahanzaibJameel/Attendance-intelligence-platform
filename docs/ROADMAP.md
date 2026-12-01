# Roadmap

The project is a solid, responsive, themed front-end with mock data. The following is an **honest path to a production-ready product**, roughly ordered by priority. Items are intentionally labeled so scope is clear.

## P0 — Make the claims true

- **Rewrite/verify docs** so nothing is overstated (in progress — see this doc set). ✅ *Docs updated to reflect real state.*
- **Remove unused dependencies** (`@radix-ui/*`, `react-window`, `react-virtualized-auto-sizer`, `jspdf`, `next-themes`, `cmdk`, and the unused `zustand` store layer) to cut install size and avoid implying features that don’t exist. ✅ *Done (2026-10-11).*
- **Disable production sourcemaps** (currently `.map` files ship in `dist/`). ✅ *Done (2026-10-11) — `vite.config.ts` → `build.sourcemap: false`.*
- **Silence React Router future-flag warnings** by opting into `v7_startTransition` and `v7_relativeSplatPath`. ✅ *Done (2026-10-11) — enabled in `src/App.tsx`.*

## P1 — Backend & data

- Introduce an API layer (documented client with base URL from env) and replace each mock query function (`fetchDashboardStats`, `fetchChartData`, in-page sample arrays) with real calls. The single mock source in `src/services/demoData.ts` makes this a thin swap.
- Define a data model (students, classes, attendance events, alerts) and a persistence strategy.
- Add optimistic updates + error/empty states already scaffolded by React Query.

## P2 — Authentication & security

- Replace the demo `localStorage` session with real authentication (e.g. token-based with refresh, httpOnly cookies preferred).
- Enforce roles **server-side**; keep client gating as UX only.
- Add input validation/authorization on every mutation.
- Production hardening: CSP and security headers, CSRF protection for state-changing requests.

## P2 — Quality & CI

- Add **Vitest + Testing Library** unit/component tests and **Playwright** end-to-end tests. ✅ *Done — 100 unit tests pass; the Dec 1, 2026 full Playwright run passed 517 tests with 20 skipped and includes IndexedDB, persistence, reset, preference, avatar, report, Kanban, drill-down, timetable, and accessibility coverage.*
- Wire a CI pipeline running `npm run lint`, `npm run build`, and tests on every PR. ✅ *Done — `.github/workflows/ci.yml` runs on push/PR.*
- Enable stricter `tsconfig` options (`noUnusedLocals`/`noUnusedParameters`). The `tsconfig.app.json` referenced in earlier docs has been removed; `tsconfig.json` is the source of truth and `tsconfig.node.json` already enforces stricter flags for config tooling.
- Add a Lighthouse/perf budget to the pipeline.

## P3 — Accessibility & polish

- Audit and improve keyboard navigation, focus management, and ARIA (dialogs, dropdowns, drawer).
- Ensure status isn’t conveyed by color alone (add text/icon cues alongside risk badges).
- Run an accessibility scanner and address violations. ✅ *Done (2026-10-12) — axe-core via Playwright with 0 violations across 18 scanned pages.*

## P4 — Features (only if the product needs them)

- Real report export (CSV/PDF) with an appropriate library. ✅ *CSV export implemented (RFC 4180 via `buildCsv`); PDF still a placeholder.*
- More analytics (belt-and-braces heuristics; ML only if there’s a real backend and use case).
- Offline data sync strategy for the PWA.

## Definition of “production-ready”

- Real backend with authn/authz and persistence, wired to the UI.
- Automated tests + CI green on every PR.
- Security headers/CSP enforced; secrets out of the client.
- Docs match reality; no unused deps; bundle budget met.
