# UGC Pathfinder — REST API Documentation

All endpoints are served under `/api/*` in `apps/web`.

## Authentication & RBAC
- `POST /api/auth/register` — Register a new `STUDENT` account.
- `POST /api/auth/login` — Authenticate and set HTTP-only JWT session cookie.
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Return current authenticated user.
- `POST /api/auth/forgot-password` — Generate password reset token.
- `POST /api/auth/reset-password` — Reset password using valid token.

## Public Reference & Exploration
- `GET /api/health` — Database and service health check.
- `GET /api/reference` — Districts (25), A/L streams (6), subjects, examination years, admission years, universities.
- `GET /api/universities` — Published universities (`?q=` search).
- `GET /api/programmes` — Paginated Uni-Codes & degree programmes (`?q=`, `?universityId=`, `?streamId=`, `?page=`, `?pageSize=`).
- `GET /api/programmes/:uniCode` — Full programme details, eligibility rules, and verified historical cut-offs.
- `GET /api/historical-cutoffs` — Verified cut-offs (`?admissionYearId=`, `?districtId=`, `?uniCode=`, `?q=`).
- `GET /api/zscore-comparison` — Compare `studentZScore` against verified cut-offs for `(districtId, uniCode)`.

## Student Endpoints (Authenticated) & Public Course Finder
- `POST /api/course-finder` — Evaluate 2025/2026 General Minimum Eligibility & Programme-Specific Eligibility for 3S results (Z-Score optional; if provided, includes historical district cut-off comparison).
- `GET / PUT /api/student-profile` — View or update A/L profile, official Z-Score, and subject grades.
- `POST /api/eligibility` — Evaluate eligibility against published UGC rules (`useProfile: true` or ad-hoc inputs).
- `GET / POST / DELETE /api/saved-courses` — Manage bookmarked Uni-Codes.
- `GET / POST / PUT / DELETE /api/preferences` — Create, reorder, update, and soft-delete student preference lists.

## Admin & Super Admin Endpoints
- `GET /api/admin/overview` — Platform KPIs.
- `GET / POST /api/admin/handbooks` — List handbooks and upload PDFs to trigger Python FastAPI extraction.
- `GET / POST /api/admin/verification` — Review and approve/reject/correct extracted cut-off records.
- `GET / POST /api/admin/eligibility-rules` — Manage eligibility rules.
- `GET /api/admin/audit-logs` — View immutable audit trail.
- `GET / PUT /api/admin/settings` — Manage global system settings (`SUPER_ADMIN` only for `PUT`).
