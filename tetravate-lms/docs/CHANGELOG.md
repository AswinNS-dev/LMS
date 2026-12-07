# TETRAVATE LMS — Change Log

All notable architectural, UI, security, and documentation changes are recorded here for future reference.

---

## [2026-12-07] — Engineering Standardization, CI/CD, Testing & Cleanup

### Added
- `AGENTS.md`: Permanent repository-wide AI engineering, security, UI/UX, and Git workflow rules.
- `.github/workflows/ci.yml`: Automated GitHub Actions CI pipeline (dependency install, static syntax/JSX lint, automated backend tests, and Vite production build).
- `tetravate-lms/backend/tests/auth.test.js` & `lms-workflows.test.js`: Automated `node:test` integration suite running against isolated `DEMO_DB_MODE=2`.
- `tetravate-lms/backend/scripts/lint.mjs` & `tetravate-lms/frontend/scripts/lint.mjs`: Syntax, JSX, and plain-JS enforcement checks.
- Documentation: `docs/DEVELOPMENT_WORKFLOW.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md`, `docs/PROJECT_STRUCTURE.md`.

### Removed
- Confirmed unused files: `organization/services/mockData.js`, `instructor/pages/Phase1PlaceholderPage.jsx`, `organization/index.d.ts`.

---

## [2026-11-30] — Demo DB 1 & 2, Back-Navigation Fix, Navbar Cleanup & LLD Module Docs

### Added
- `backend/.env` & `backend/.env.example`: Added `DEMO_DB_MODE` (`1` = PostgreSQL/Supabase with SQLite3 Demo DB 1 fallback; `2` = SQLite3 Demo DB 2 exact schema replica).
- Separate LLD-aligned documentation files in `docs/`:
  - `docs/M01_M02_PLATFORM_AND_TENANT.md`
  - `docs/M03_M04_AUTH_AND_USERS.md`
  - `docs/M05_M08_COURSES_CONTENT_ENROLLMENT_PROGRESS.md`
  - `docs/M09_M10_ASSESSMENTS_AND_GRADING.md`
  - `docs/M11_M15_AI_ANALYTICS_NOTIFICATIONS_BILLING.md`
  - `docs/API_ROUTING.md`

### Changed
- `backend/config/sqliteDb.js` & `backend/config/db.js`: Added `DEMO_DB_MODE=2` full relational SQLite3 replica (`tetravate_demo_replica.db`) and 4 distinct role passwords (`Platform@2026`, `OrgAdmin@2026`, `Instructor@2026`, `Learner@2026`).
- `frontend/src/components/Navbar.jsx`: Removed the `Home` link from the navbar.
- `frontend/src/pages/LandingPage.jsx`: Redirects already-authenticated users to their role workspace so browser Back navigation from portals never drops back to `/#modules`.
- `frontend/src/pages/LoginPage.jsx`: Updated Demo Credentials panel with distinct passwords for each of the 4 roles.

---

## [2026-11-30] — Clean Enterprise Landing Page & Full Responsive Breakpoints

### Changed
- `frontend/src/pages/LandingPage.jsx`: Removed Featured Courses and Modules/Capabilities sections; replaced with a clean enterprise LMS landing page (Hero, Why TETRAVATE, 3-step How It Works, and CTA).
- `frontend/src/components/Navbar.jsx`: Simplified navigation links (`Home` + role workspace when signed in) and added a responsive mobile drawer menu (`<= 640px`).
- `frontend/src/styles/index.css`: Added explicit responsive breakpoints for mobile (`<= 640px`), tablet (`<= 1024px`), laptop, and desktop (`1025px+`) with `minmax(0, 1fr)` grids to prevent horizontal overflow on small screens.
- `frontend/src/pages/LoginPage.jsx`: Made demo credential rows wrap cleanly on narrow mobile screens.

---

## [2026-11-30] — SQLite3 Offline Demo DB & Automatic Supabase/PostgreSQL Fallback

### Added
- `backend/config/sqliteDb.js`: Built-in `node:sqlite` (`DatabaseSync`) demo database stored at `backend/data/tetravate_demo.db`, auto-seeded with core organizations, demo users (`platform@tetravate.local`, `admin1@tetravate.local`, `instructor1a@tetravate.local`, `learner1a@tetravate.local`), courses, and enrollments, plus a `pg`-compatible `$1, $2` query translator.
- `frontend/src/App.jsx` (`OfflineDbIndicator`): Displays a subtle `Offline DB` badge in the bottom-right corner when running on the SQLite3 demo database, and shows nothing when connected to Supabase/PostgreSQL.

### Changed
- `backend/config/db.js`: Added automatic fallback to SQLite3 when `DATABASE_URL` (Supabase/PostgreSQL) is unreachable or encounters network/connection errors.
- `backend/controllers/healthController.js`: Reports `mode` (`'sqlite'` | `'postgres'`) and `offlineDb` boolean under `services.database`.
- `frontend/src/pages/LoginPage.jsx`: Added `platform@tetravate.local` to the clickable Demo Credentials panel.
- `.gitignore`: Ignored `*.db` and `backend/data/`.

---

## [2026-11-30] — Real-World LMS Landing Page, Demo Credentials & Complete Module Docs

### Added
- `docs/MODULES_REFERENCE.md`: Complete reference documenting every module (`Public/Auth`, `Platform Admin`, `Organization Admin`, `Instructor`, `Learner`), current phase/status, every page under each module, and demo credentials.
- `frontend/src/pages/LoginPage.jsx`: Added clickable **Demo Credentials** panel below the Sign In form for quick testing across roles.

### Changed
- `frontend/src/pages/LandingPage.jsx`: Redesigned as a real-world enterprise LMS landing page (removed the 4 popping-out portal cards and developer jargon; kept hero CTA, value pillars, featured courses, all 15 LMS capabilities, and bottom CTA).
- `frontend/src/components/Navbar.jsx`: Removed `API Online/Offline` status badge and `System Status` link so end users see a clean LMS navigation bar with a single `Sign In` CTA (or role workspace + `Sign Out` when authenticated).
- `frontend/src/layouts/MainLayout.jsx` & `frontend/src/components/CourseList.jsx`: Removed developer-facing footer/API endpoint labels.

---

## [2026-11-30] — Landing Page, Organization Theme Unification & Role-Based Access Audit

### Added
- `frontend/src/pages/LandingPage.jsx`: Enterprise LMS landing page mounted at `/` displaying the hero section, all 4 role portals (`Platform Admin`, `Organization Admin`, `Instructor`, `Learner`), live course catalog preview, and all 15 LMS modules (`M01–M15`).
- `frontend/src/components/RequireRole.jsx`: Reusable role-based route guard redirecting unauthenticated users to `/login` and blocking mismatched roles with a clear access-denied view.
- `docs/PROJECT_AUDIT.md`: Full codebase audit covering frontend modules, backend APIs, database migrations (`001`–`008`), and security/UX findings.
- `docs/CHANGELOG.md`: Ongoing change log for tracking project updates.

### Changed
- `frontend/src/routes/AppRoutes.jsx`:
  - Mounted `LandingPage` at `/`.
  - Moved `DashboardPage` (system connection & architecture view) to `/platform-status`.
  - Wrapped `/organization/*` with `RequireRole` (`ORG_ADMIN`, `PLATFORM_ADMIN`) and `/platform-admin/*` with `RequireRole` (`PLATFORM_ADMIN`).
- `frontend/src/styles/index.css`:
  - Replaced legacy dark/indigo navbar, brand, badge, and button hover colors with the Organization Admin palette (`#1E3A8A`, `#2563EB`, `#EFF6FF`, `#F4F6F9`, `#FFFFFF`, `#0F172A`, `#E2E8F0`).
- `frontend/src/modules/learner/styles/learner.css`:
  - Aligned `.lr-root` light and dark mode CSS custom properties with the exact Organization Admin palette (`#F4F6F9` / `#2563EB` light; `#0B1120` / `#111827` / `#3B82F6` dark).
- `frontend/src/components/Navbar.jsx`:
  - Added light/dark theme toggle (`tetravate_theme` in `localStorage`).
  - Replaced unconditional admin links with role-aware workspace links (shown only when signed in).
  - Updated navigation links to `Home`, `Courses`, `Modules`, role workspace (when authenticated), and `System Status`.
- `frontend/src/components/CourseList.jsx` & `frontend/src/components/ModuleMatrix.jsx`:
  - Replaced hardcoded `#818cf8` accent text with `var(--color-primary)`.

---

## [2026-11-25] — V1.0 Plain JavaScript Client-Server Restructure
- Migrated from TypeScript/Prisma monorepo (`apps/web`, `apps/api`) to plain JavaScript ES modules (`frontend/`, `backend/`, `database/schema/`).
- Implemented `pg` parameterized SQL models, `scrypt` password hashing, HS256 JWT auth, RBAC middleware, and multi-tenant isolation by `organization_id`.
