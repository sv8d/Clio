# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three institutional groups share one platform:
- **Administrators** — manage users, courses, schedules, attendance, announcements and institutional settings. A super admin holds full control; sub-admins hold a granular permission subset (`users`, `courses`, `schedules`, `lab-schedules`, `attendance`, `announcements`).
- **Faculty** — teach assigned courses, mark attendance, publish and manage their own announcements, and read schedules and notifications.
- **Students** — enroll in courses, read personal schedules and attendance, read targeted announcements, and print an official study load.

Primary situation: daily academic operations inside a college/university — timetabling, attendance, enrollment and institutional communication.

## Product Purpose

CLIO is a unified academic management system that connects administrators, faculty and students in one workspace. Success is measured by how quickly each role can answer its own question: administrators — what is happening across the institution and what needs attention; faculty — what must be taught, managed or attended to today; students — what their academic life looks like and what is coming up.

## Positioning

A single academic record system with role-specific workspaces built on one shared design language: institutional-grade structure without the generic student-information-system feel. The name comes from Clio, the Muse of History — historical records and the preservation of knowledge.

## Operating Context

- JWT-authenticated React SPA over an Express/Mongoose API; three role homes at `/admin`, `/faculty`, `/student`.
- Academic cycles are expressed as `schoolYear` and `semester` values on schedule documents; no dedicated academic-period endpoint exists.
- Faculty mark attendance per course/date with four states: present, absent, late, excused; duplicate prevention is a compound unique key on student + course + date.
- Weekly timetables use drag-and-drop scheduling with conflict detection (course, room, instructor, student).
- Student study load is printable and exportable to PDF; schedule grids are printable from the planners.
- Notifications carry in-app deep links (`link` field) and unread state.

## Capabilities and Constraints

- Preserve all existing functionality: JWT auth, three roles, granular sub-admin permissions, protected routes, user CRUD, course management, faculty assignment, student enrollment, class and laboratory scheduling, drag-and-drop, attendance marking with duplicate prevention and summaries, announcement targeting and pinning, notifications with unread tracking and deep links, settings with student-ID prefix/counter, printable study load and PDF export.
- Do not rewrite the backend, replace MongoDB, replace auth architecture, remove features, or introduce unnecessary dependencies. Preserve API contracts; use real API data only — no mock data or hardcoded dashboard statistics.
- Learned from the repository: laboratory schedules are derived from courses of type `laboratory` (no separate lab model or endpoint); `GET /api/attendance/export` returns CSV, not JSON; attendance summary `percentage` is a string; login returns a hand-picked user subset; hard-coded legacy notification `link` strings match existing routes exactly.
- Confirmed during redesign: demo credentials move behind a discreet, dev-oriented disclosure on the login screen; academic-year/semester context is derived from existing schedule data with a neutral fallback.
- Security: use environment-configured secrets only; keep backend authorization checks; do not rely on frontend role checks alone.

## Brand Commitments

- Name: **CLIO**. Tagline: **Knowledge, organized.**
- Identity: neo-classical minimalism — Swiss restraint, editorial typography, subtle classical-architecture references. Predominantly light; replaces the previous dark Trophe identity everywhere.
- Brand ideas: classical scholarship, Greek and Roman architecture, institutional heritage, academic publications, contemporary editorial design, modern education technology.
- Explicitly not: generic admin template, typical SIS, recolored Bootstrap dashboard, mythology-themed site, card/gradient-heavy dashboard.
- Typography system: **DM Serif Display** for wordmark, login headings, major editorial headings and selected highlights; **Manrope** for all interface text. Logo is a minimal CLIO wordmark plus an architectural C monogram; no goddess illustrations, graduation caps or decorative mythology.
- Visual language: restrained color, strong hierarchy, intentional whitespace, subtle warm borders over shadows, consistent alignment, functional density, one cohesive product across all three roles.

## Evidence on Hand

- Existing full-stack application in `X:\trophe` (`backend/`, `frontend/`) with API documentation in the repository root.
- Legacy visual implementation: dark slate/blue Trophe UI with Heroicons (`react-icons/hi`), Inter font, `trophe_*` localStorage keys, inline SVG owl/laurel logo. It is evidence of function, not authority over the replacement look.
- Demo data is available via a local seed script; no production analytics endpoints exist beyond list/count responses, so dashboards must derive metrics from existing list APIs.

## Product Principles

1. One design system across all roles; role difference appears in task and hierarchy, not in visual language.
2. Information stays operationally useful — minimalism never removes needed data.
3. The interface reads as the digital infrastructure of a prestigious academic institution.
4. Every statistic comes from real API data; never fabricate.
5. Familiar web controls and native affordances come before expression on working screens.

## Accessibility & Inclusion

WCAG AA contrast for body and interface text, strong focus states, keyboard-accessible navigation and controls, `prefers-reduced-motion` support, touch-target sizes that work on tablet and mobile, and responsive layouts that reconsider hierarchy rather than shrinking desktop.
