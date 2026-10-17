# Contributing

Thanks for your interest in improving the Attendance Intelligence Platform. This guide reflects the project’s **current** workflow.

## Ground rules

- This is a **front-end prototype** with mocked data. Keep changes consistent with that reality and avoid introducing enterprise claims that aren’t backed by code.
- Keep the build green: `npm run build`, `npm run lint`, and the dev server must all pass.
- Accessibility and responsive behavior matter here — verify changes at mobile and desktop widths and keep interactive controls labeled.

## Getting set up

```bash
npm install
npm run dev
```

## Branching & commits

- Use short-lived branches: `feat/…`, `fix/…`, `chore/…`, `docs/…`.
- Follow **Conventional Commits**, e.g. `feat(dashboard): add at-risk filter` or `fix(theme): persist system preference on first paint`.
- Keep commits focused; rebase to keep history clean before opening a PR.

## Pull requests

- Describe **what** changed and **why**, and include screenshots/GIFs for UI changes.
- Confirm the checklist below.
- Link related issues when applicable.

### PR checklist

- [ ] `npm run lint` passes (zero warnings)
- [ ] `npm run typecheck` passes
- [ ] `npm test` passes; add/extend tests for changed behavior
- [ ] `npm run build` passes
- [ ] UI verified in light **and** dark themes
- [ ] Layout verified at mobile (~375px) and desktop (~1440px) with no horizontal overflow
- [ ] No new debug `console.*` logging left in production paths (real error logging is fine)
- [ ] Docs updated if behavior or setup changed

## Code style

- TypeScript, strict mode. Prefer explicit types; avoid `any`.
- Function components with hooks; keep components small and composable.
- Tailwind utility classes for styling; where a CSS module is needed, place it next to the component and prefer Tailwind utilities with paired `dark:` classes for its rules.
- Theming: use **semantic** color utilities (`bg-surface-0 dark:bg-surface-950`, `text-gray-900 dark:text-gray-100`) rather than hard-coded hex values. See [docs/THEMING.md](docs/THEMING.md).
- Follow existing folder conventions under `src/`.

## Testing

The project has automated quality gates that CI enforces (`.github/workflows/ci.yml`):

- **Unit / component tests** — Vitest + React Testing Library. Run `npm test` (one-shot) or `npm run test:watch`. Tests live next to the code as `*.test.ts(x)` under `src/` with shared setup in `src/test/setup.ts` (matchMedia/localStorage polyfills).
- **Type check** — `npm run typecheck` (`tsc -b`). Test files are excluded from this build (see `tsconfig.json` → `exclude`); they are transformed by Vitest.
- **End-to-end smoke tests** — Playwright under `e2e/`. Run `npm run e2e:install` once to fetch the browser, then `npm run e2e` (it builds and previews automatically).

## Reporting security issues

Please do **not** open public issues for security problems. See [SECURITY.md](SECURITY.md) for how to report them responsibly.
