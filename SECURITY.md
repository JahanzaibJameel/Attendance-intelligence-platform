# Security Policy

> This project is a **front-end prototype**. It has **no server, no real authentication, and no network calls**. The following describes its actual security posture and how to report issues.

## Posture (current)

- **Authentication:** demo/session state is a boolean + user object stored in `localStorage`. The demo login accepts any credentials. **This is not secure** and is bypassable by editing `localStorage`. Roles in the UI (`admin`/`teacher`/`student`) are enforced client-side only.
- **Authorization:** route/menu gating is presentational; it is not a security boundary.
- **Data:** all data is mocked and stored locally; nothing sensitive should be entered.
- **XSS/CSRF/CSP:** there is no use of `dangerouslySetInnerHTML`/`innerHTML`, and there are no state-changing server requests, so XSS/CSRF surfaces are minimal today. No Content-Security-Policy or security headers are configured (there is no server to configure them on yet).
- **Source & secrets:** production builds do **not** emit sourcemaps (`vite.config.ts` → `build.sourcemap: false`); don’t commit secrets. Env variables are intended for future backend integration (see `.env.example`).

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Instead, report responsibly to the maintainers directly (private message/email to the project owner), including:

- A description of the issue and its impact
- Steps to reproduce
- Affected files/routes/components
- Any suggested remediation

Maintainers will acknowledge reports and coordinate a fix and disclosure timeline.

## When this changes

If/when a backend and real auth are added, this document must be updated to cover token/session handling, CSP/security headers, CSRF protection, input validation, and dependency scanning.
