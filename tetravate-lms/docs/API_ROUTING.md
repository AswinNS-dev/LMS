# TETRAVATE LMS V1.0 — API & Frontend Routing Reference

## 1. Backend REST API Routes (`backend/routes/index.js`, prefix `/api/v1`)

| Mount Path | Router File | Auth / Role Guard | Purpose |
| --- | --- | --- | --- |
| `/api/v1/health` | `routes/healthRoutes.js` | Public | Server & DB status (`mode: 'postgres' \| 'sqlite'`, `offlineDb`) |
| `/api/v1/auth` | `routes/authRoutes.js` | Public (`/login`, `/register`) + JWT (`/me`) | Authentication, registration, session profile |
| `/api/v1/courses` | `routes/courseRoutes.js` | OptionalAuth (`GET`) / RBAC (`POST`, `PATCH`, `DELETE`) | Tenant-scoped course catalog & CRUD |
| `/api/v1/organizations` | `routes/organizationRoutes.js` | `authenticate` + `requireTenant` + `ORG_ADMIN`/`PLATFORM_ADMIN` | Current tenant profile & member directory |
| `/api/v1/enrollments` | `routes/enrollmentRoutes.js` | `authenticate` + `requireTenant` | Learner enrollments |
| `/api/v1/learner` | `routes/learnerRoutes.js` | `authenticate` + `requireTenant` + `LEARNER` | Learner dashboard, lessons, assessments, certificates, AI |
| `/api/v1/instructor` | `modules/instructor/routes/instructorRoutes.js` | `authenticate` + `requireTenant` + `INSTRUCTOR` | Instructor courses, content, assignments, quizzes, attendance |
| `/api/v1/platform-admin` | `modules/platform-admin/routes/platformAdminRoutes.js` | `authenticate` + `PLATFORM_ADMIN` | Global tenant, user, course, subscription, audit management |

---

## 2. Frontend React Router Map (`frontend/src/routes/AppRoutes.jsx`)

| Path | Component / Module | Access |
| --- | --- | --- |
| `/` | `LandingPage` | Public (redirects authenticated users to their role workspace) |
| `/login` | `LoginPage` | Public |
| `/register` | `RegisterOrganizationPage` | Public |
| `/forgot-password` | `ForgotPasswordPage` | Public |
| `/courses` | `CoursesPage` | Public / Authenticated |
| `/organizations` | `OrganizationsPage` | Authenticated |
| `/platform-status` | `DashboardPage` | Internal diagnostics |
| `/platform-admin/*` | `PlatformAdminModule` | `RequireRole(['PLATFORM_ADMIN'])` |
| `/organization/*` | `OrganizationModule` | `RequireRole(['ORG_ADMIN', 'PLATFORM_ADMIN'])` |
| `/instructor/*` | `InstructorRoutes` | `InstructorRoute` (`INSTRUCTOR`) |
| `/learner/*` | `LearnerRoutes` | `RequireLearner` (`LEARNER`) |
