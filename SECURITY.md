# Security Policy

> This project is a **front-end prototype**. It has **no server, no real authentication, and no network calls**. The following describes its actual security posture and how to report issues.

## Posture (current)

- **Authentication:** there is no real authentication. The login accepts only the three sample accounts shown on `/login` (all use the demo password `123456`). A boolean and user object are stored in `localStorage`. **This is not secure** and is bypassable by editing browser storage.
- **Authorization:** roles and route/menu checks are client-side presentation behavior only. They are user-editable and are **not a security boundary**; they do not protect data or enforce permissions.
- **Data:** data is mocked and stored in browser-local storage; nothing sensitive should be entered.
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
