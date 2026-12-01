# Features, Routes & Workflow Status

This project is a **front-end portfolio prototype**: a responsive, themeable attendance-management UI with **mock data** and **demo-only authentication**. This page lists what is implemented, the workflows you can complete, and what is intentionally deferred. It is kept accurate as features change.

## Demo-only limits (applies to everything below)
- Core demo records are **mocked** in `src/services/demoData.ts` and persist in browser IndexedDB. CRUD changes, attendance, notifications, alerts, academics, avatars, and related data survive reload in this browser. There is still **no backend/server**, no real auth, no shared database, and no production security.
- **Role checks are UI-only.** Session flags and role values are stored in editable browser `localStorage`; route/menu gating does not authenticate users, authorize requests, or protect data.

## Route inventory

| Route | Status | Workflow |
| --- | --- | --- |
| `/login` | Implemented (demo) | Accepts only the three sample accounts shown on the page (password `123456`); sets an editable demo session in `localStorage`. This is not real authentication. |
| `/forgot-password` | Informational | Explains password recovery is unavailable in the frontend-only demo and returns to sign in. |
| `/` | Implemented | Redirects to `/dashboard`. |
| `/dashboard` | Implemented (mock) | KPI tiles, attendance trend, at-risk table, activity feed; “Mark Attendance” → `/attendance`, “Export Report” demo toast. |
| `/attendance` | Implemented | Attendance register: pick class + date, mark Present/Absent/Late/Excused, mark-all, Save; **per-student correction** (validated new status + reason) with a client-side demo audit trail; corrections propagate to Analytics/Reports. Supports `?class=<id>`. |
| `/students` | Implemented (demo) | Directory: search (name/roll/email), class/risk/status filters, sort, pagination, student editing, responsive mobile cards, and bulk status changes. |
| `/students/:id` | Implemented (demo) | Student detail: profile, performance, recent attendance, edit workflow, and link to interventions. |
| `/teachers` | **New / Implemented** | Teacher directory with search + subject filter; view profile. |
| `/teachers/:id` | **New / Implemented** | Teacher profile + assigned classes (link to their register). |
| `/classes` | Implemented (demo CRUD) | Search/filter, class create/edit/delete with duplicate/reference checks, student listing, and attendance navigation. Data persists in browser IndexedDB. |
| `/subjects` | Implemented (CRUD) | Subject create/edit/delete with validation (required name/code, trim, duplicate detection, class/teacher validation) and reference-aware delete (blocked while used by the timetable). Accessible confirmation for delete. |
| `/timetable` | Implemented (CRUD) | Weekly timetable by class or teacher with create/edit/delete; validates class/subject/teacher/day and time order, and rejects conflicting/overlapping lessons for the same teacher or class (adjacent lessons allowed; edit excludes itself). URL-synced selection preserved. |
| `/users` | **New / Implemented** | User directory: search + role/status filters, validated edit of name/email + demo role/status (browser-persistent; own role locked). Role-aware access matches routes. |
| `/academics` | **New / Implemented** | Academic terms + holidays CRUD with date/order/duplicate/overlap validation and reference-aware delete (demo session). |
| `/analytics` | Implemented (derived) | Attendance rate, status breakdown, 7-day trend, and class-performance table computed from the same register data as the register; class + date filters. |
| `/alerts` | Implemented (interactive) | Risk alerts derived from attendance: severity/status filters, search, expandable detail (student/class/attendance/risk) with a student link, and acknowledge/dismiss/reactivate (demo session). |
| `/interventions` | Implemented (frontend-only) | Follow-up notes linked to alerts with owner, due date, and status; stored in browser `localStorage`. |
| `/reports` | Implemented (derived) | Report generator (class summary / daily / student history) with filters, correct header-excluded pagination, CSV export (RFC 4180), and browser print-to-PDF. |
| `/notifications` | **New / Implemented** | Notifications center: mark read, mark all read, clear; deep-links to targets. |
| `/settings` | Implemented (local persistence) | Notification preferences + language/date format with Save / Cancel / Reset-to-defaults; persisted in `localStorage` and restored after reload. |
| `/profile` | Implemented (editable + local persistence) | Editable name/email/phone/department with validation, Save/Cancel/Reset, persisted and restored after reload; role/account fields read-only and labelled demo. |
| `*` (404) | Implemented | Not-found with navigation back. |

Navigation: sidebar (`Dashboard, Attendance, Students, Teachers, Classes, Subjects, Timetable, Analytics, Alerts, Interventions, Reports, Notifications, Users, Academics, Settings`), header search → `/students?q=`, header notifications → `/notifications`, user menu → Profile/Settings/logout.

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
11. **Manage users & roles (demo)** — `/users`: edit name/role/status; role/status changes persist in browser IndexedDB and never grant real authorization.
12. **Administer academics** — `/academics`: create/edit/delete academic terms and holidays with validation.
13. **Correct an attendance record** — `/attendance`: per-student correction with a reason and a demo audit entry; the register, Analytics and Reports reflect the corrected status.
14. **Manage students and classes** — `/students` edits student details and applies bulk statuses; `/classes` supports class CRUD, search, filtering, and navigation to students or attendance.
15. **Track interventions and export reports** — `/alerts` links a risk to a local follow-up task; `/reports` supports CSV and browser print-to-PDF (choose “Save as PDF” in the print dialog).

## Audit & testing
- **Unit/component:** Vitest — theme switching + persistence, routing/role guards, shared utilities, date calc, error boundary, login markup, role-aware navigation, IndexedDB migrations/seeding, drawer keyboard, search filter-chips, status badges, the demo data-service (list/filter/register/notifications/reports/alert-status/users/terms/holidays/corrections/subjects/timetable), validation helpers (dates/terms/conflicts/users), CSV/summarise/range helpers, and settings/profile validation + persistence. **96 tests pass.**
- **E2E (Playwright):** login, app shell + mobile drawer, core CRUD and reload persistence, notification/alert state, reset/reseed, notification preferences, profile avatar storage, CSV export, derived analytics, academic administration, attendance correction, subject/timetable validation, dashboard consistency, role-aware access/navigation, and **axe-core accessibility scans** with **0 violations** across login, dashboard (light/dark), students, classes, alerts, settings, profile, teachers, attendance, notifications, analytics, reports, subjects, timetable, users, and academics.
- **CI:** `npm ci → lint → tsc → tests → build → e2e`.

## Attendance metric definitions

Two related-but-distinct measures exist by design (they legitimately answer different questions) and are labeled to match:

- **Student-period attendance (term average).** `round(mean(student.attendanceRate))`. Used by the **Dashboard** KPI (“Average across students (term)”) and the **Reports** class summary (per-class mean). Answers: “how is a student/class doing overall?”
- **Register-derived attendance (per day / date range).** `round((present + late) / (present + absent + late) × 100)` via `summarizeAttendance`. Used by the **Attendance** register rate, the **Analytics** KPI (“Today’s attendance rate”), and the 7-day trend. Answers: “how was attendance for a specific day/range?”

**Shared rule (`src/services/queryUtils.ts` → `summarizeAttendance`):** excused absences are **excluded from the rate denominator** (an excused day is not penalized) though still counted in `marked` and reported separately; when nothing is applicable (empty or all-excused) the rate is `0`. Attendance **corrections** update the single register entry for that student/class/date, so every dependent metric recomputes from one record (no double-counting). A regression test asserts one record per student per day.

## Genuinely deferred (not done — documented, not claimed)
- The two measures above intentionally remain distinct; unifying them behind one number is a product decision, not a bug.
- **IndexedDB persistence scope** — students, classes, subjects, timetable, attendance/corrections, notifications, alerts, users, academics, and avatars persist in browser storage. Authentication remains demo-only, interventions use browser localStorage, and data can be reset from Settings.
- **Intervention tracking** — risk alerts are derived and can be acknowledged/dismissed, but there is no linked notes/tasks workflow.
- No backend/real authentication/backend persistence; see the demo-only note above.
