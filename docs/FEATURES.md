# Features, Routes & Workflow Status

This project is a **front-end portfolio prototype**: a responsive, themeable attendance-management UI with **mock data** and **demo-only authentication**. This page lists what is implemented, the workflows you can complete, and what is intentionally deferred. It is kept accurate as features change.

## Demo-only limits (applies to everything below)
- All data is **mocked** in `src/services/demoData.ts` (deterministic, in-memory). Actions (marking attendance, editing, notifications) affect only the current session and **reset on reload** — there is **no backend/server**, no persistence, no real auth, and no production security.

## Route inventory

| Route | Status | Workflow |
| --- | --- | --- |
| `/login` | Implemented (demo) | Any credentials accepted; sets a demo session in `localStorage`. |
| `/` | Implemented | Redirects to `/dashboard`. |
| `/dashboard` | Implemented (mock) | KPI tiles, attendance trend, at-risk table, activity feed; “Mark Attendance” → `/attendance`, “Export Report” demo toast. |
| `/attendance` | Implemented | Attendance register: pick class + date, mark Present/Absent/Late/Excused, mark-all, Save; **per-student correction** (validated new status + reason) with a client-side demo audit trail; corrections propagate to Analytics/Reports. Supports `?class=<id>`. |
| `/students` | **Now functional** | Directory: search (name/roll/email), class/risk/status filters, sort, pagination; View → detail. |
| `/students/:id` | Implemented (mock) | Student detail: profile, performance, recent attendance; back to Students. |
| `/teachers` | **New / Implemented** | Teacher directory with search + subject filter; view profile. |
| `/teachers/:id` | **New / Implemented** | Teacher profile + assigned classes (link to their register). |
| `/classes` | Implemented (static mock) | Class cards; View Details / Mark Attendance → `/attendance`. |
| `/subjects` | Implemented (CRUD) | Subject create/edit/delete with validation (required name/code, trim, duplicate detection, class/teacher validation) and reference-aware delete (blocked while used by the timetable). Accessible confirmation for delete. |
| `/timetable` | Implemented (CRUD) | Weekly timetable by class or teacher with create/edit/delete; validates class/subject/teacher/day and time order, and rejects conflicting/overlapping lessons for the same teacher or class (adjacent lessons allowed; edit excludes itself). URL-synced selection preserved. |
| `/users` | **New / Implemented** | User directory: search + role/status filters, validated edit of name/email + demo role/status (session-only; own role locked). Role-aware access matches routes. |
| `/academics` | **New / Implemented** | Academic terms + holidays CRUD with date/order/duplicate/overlap validation and reference-aware delete (demo session). |
| `/analytics` | Implemented (derived) | Attendance rate, status breakdown, 7-day trend, and class-performance table computed from the same register data as the register; class + date filters. |
| `/alerts` | Implemented (interactive) | Risk alerts derived from attendance: severity/status filters, search, expandable detail (student/class/attendance/risk) with a student link, and acknowledge/dismiss/reactivate (demo session). |
| `/reports` | Implemented (derived) | Report generator (class summary / daily / student history) with filters, sorted + paginated preview, empty/invalid handling, and CSV export (RFC 4180). |
| `/notifications` | **New / Implemented** | Notifications center: mark read, mark all read, clear; deep-links to targets. |
| `/settings` | Implemented (local persistence) | Notification preferences + language/date format with Save / Cancel / Reset-to-defaults; persisted in `localStorage` and restored after reload. |
| `/profile` | Implemented (editable + local persistence) | Editable name/email/phone/department with validation, Save/Cancel/Reset, persisted and restored after reload; role/account fields read-only and labelled demo. |
| `*` (404) | Implemented | Not-found with navigation back. |

Navigation: sidebar (`Dashboard, Attendance, Students, Teachers, Classes, Subjects, Timetable, Analytics, Alerts, Reports, Notifications, Users, Academics, Settings`), header search → `/students?q=`, header notifications → `/notifications`, user menu → Profile/Settings.

## Completed workflows (in the front-end demo)
1. **Mark attendance** — `/attendance`: choose a class/date, mark each student, “Mark all present”, Save (success toast).
2. **Find a student** — `/students`: search/filter/sort/paginate → View detail.
3. **Browse teachers** — `/teachers`: search/filter → profile → assigned classes → that class's register.
4. **Read/clear notifications** — `/notifications` and the header badge (unread count).
5. **Login → dashboard** — demo login lands on the signed-in shell.
6. **Generate & export reports** — `/reports`: class summary, daily attendance (class + date), or a student's history → sorted/paginated preview → **download CSV**.
7. **Analyze attendance** — `/analytics`: rate, status breakdown, 7-day trend, and per-class performance derived from the register, with class + date filters.
8. **Browse subjects & timetable** — `/subjects` → class timetable; `/timetable` view by class or teacher.
9. **Triage attendance alerts** — `/alerts`: filter by severity/status, open a student's details, and acknowledge/dismiss risk alerts (demo session).
10. **Persist preferences & profile** — `/settings` (notification/regional prefs) and `/profile` (editable fields) save to `localStorage` and survive reload; malformed/missing storage falls back to defaults.
11. **Manage users & roles (demo)** — `/users`: edit name/role/status; role/status changes are session-only and never grant real authorization.
12. **Administer academics** — `/academics`: create/edit/delete academic terms and holidays with validation.
13. **Correct an attendance record** — `/attendance`: per-student correction with a reason and a demo audit entry; the register, Analytics and Reports reflect the corrected status.

## Audit & testing
- **Unit/component:** Vitest — theme switching + persistence, routing/role guards, shared utilities, date calc, error boundary, login markup, drawer keyboard, search filter-chips, the demo data-service (list/filter/register/notifications/reports/alert-status/users/terms/holidays/corrections/subjects/timetable), validation helpers (dates/terms/conflicts/users), CSV/summarise/range helpers, and settings/profile validation + persistence. **79 tests.**
- **E2E (Playwright):** login, app shell + mobile drawer, the workflows above (incl. CSV export, derived analytics, users role change, academic term CRUD, attendance correction, subject create + duplicate, timetable conflict, dashboard/students consistency, and role-aware access denial), and **axe-core accessibility scans** with **0 violations** across login, dashboard (light/dark), students, classes, alerts, settings, profile, teachers, attendance, notifications, analytics, reports, subjects, timetable, users, and academics. **105 substantive tests + 415 viewport-audit permutations (520 total).**
- **CI:** `npm ci → lint → tsc → tests → build → e2e`.

## Attendance metric definitions

Two related-but-distinct measures exist by design (they legitimately answer different questions) and are labeled to match:

- **Student-period attendance (term average).** `round(mean(student.attendanceRate))`. Used by the **Dashboard** KPI (“Average across students (term)”) and the **Reports** class summary (per-class mean). Answers: “how is a student/class doing overall?”
- **Register-derived attendance (per day / date range).** `round((present + late) / (present + absent + late) × 100)` via `summarizeAttendance`. Used by the **Attendance** register rate, the **Analytics** KPI (“Today’s attendance rate”), and the 7-day trend. Answers: “how was attendance for a specific day/range?”

**Shared rule (`src/services/queryUtils.ts` → `summarizeAttendance`):** excused absences are **excluded from the rate denominator** (an excused day is not penalized) though still counted in `marked` and reported separately; when nothing is applicable (empty or all-excused) the rate is `0`. Attendance **corrections** update the single register entry for that student/class/date, so every dependent metric recomputes from one record (no double-counting). A regression test asserts one record per student per day.

## Genuinely deferred (not done — documented, not claimed)
- The two measures above intentionally remain distinct; unifying them behind one number is a product decision, not a bug.
- **Local persistence for academics** — subjects, timetable, terms and holidays are session-only (reset on reload). Persisting them via a documented `localStorage` schema with safe reload-restore isn't implemented yet (settings/profile already persist).
- **Intervention tracking** — risk alerts are derived and can be acknowledged/dismissed, but there is no linked notes/tasks workflow.
- No backend/real authentication/backend persistence; see the demo-only note above.
