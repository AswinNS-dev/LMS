# TETRAVATE LMS — Permanent AI Agent & Engineering Rules

All AI coding agents and developers working in this repository **must** follow these rules.

---

## 1. Technology Stack & Architecture Rules

- **Frontend:** React 18, plain JavaScript (ES modules, `.js` / `.jsx`), Vite, React Router DOM v6, Lucide React, CSS custom properties.
- **Backend:** Node.js (v20+), Express.js, plain JavaScript (ES modules), `pg` (node-postgres) with parameterized SQL (`$1`, `$2`, ...).
- **Database:** PostgreSQL (Supabase in production/staging) with SQLite3 (`node:sqlite`) offline demo fallback (`DEMO_DB_MODE=1|2`).
- **Deployment:** Vercel (`vercel.json` + `tetravate-lms/api/index.js`) with GitHub Actions CI quality gates.

### Strict Restrictions
- **Do NOT** use TypeScript (`.ts`, `.tsx`, `.d.ts`), Next.js, NestJS, Prisma, or other ORMs.
- **Do NOT** introduce microservices or unnecessary frameworks/dependencies without explicit approval.
- **Do NOT** rewrite existing working modules from scratch.
- Maintain strict separation between UI (`pages/`, `components/`), hooks/state (`hooks/`), API clients (`services/`), Express routes/controllers (`routes/`, `controllers/`), business logic (`services/`), and parameterized SQL (`models/`).

---

## 2. Development Rules

Every agent **must**:
1. Inspect the existing implementation and dependencies before modifying any file.
2. Identify all modules affected by a change (Platform Admin, Organization, Instructor, Learner, Auth).
3. Reuse existing shared components, hooks, and API helpers (`useAuth`, `RequireRole`, `sendResponse`, `query`).
4. Implement proper loading, empty, error, and success states for every asynchronous operation.
5. Maintain responsive layouts across mobile (`<= 640px`), tablet (`<= 1024px`), laptop, and desktop (`1025px+`).
6. Verify that existing functionality remains intact before completing a task.

Every agent must **never**:
- Replace working functionality with mock data, stubs, or placeholder implementations.
- Add hardcoded demo values to production business logic (only the 4 approved demo login accounts may be displayed on `LoginPage.jsx`).
- Bypass `authenticate`, `authorizeRoles`, or `requireTenant` middleware.
- Hide errors with empty `catch` blocks or fake success toasts.
- Modify unrelated modules or delete files without first verifying zero references across routes, dynamic imports, and build configs.

---

## 3. Database & API Rules

- All API responses must use the standard envelope via `backend/utils/response.js`:
  `{ success, message, data, error, timestamp }`.
- Validate all incoming request payloads before database operations.
- Use parameterized SQL queries (`$1`, `$2`, ...) to prevent SQL injection.
- Enforce multi-tenant isolation by scoping queries with `organization_id = req.user.organizationId`.
- Wrap multi-step mutations requiring atomicity in `withTransaction(...)` (`backend/config/db.js`).
- Never expose `password_hash`, `JWT_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` in frontend code or API responses.
- Use additive, non-destructive SQL migration files in `tetravate-lms/database/schema/` for schema changes.
- Never reset or drop production databases during development or testing.

---

## 4. UI/UX & Design System Rules

- Strictly follow the approved **TETRAVATE LMS Enterprise Design System**:
  - **Light Mode (Default):** `#F4F6F9` canvas, `#FFFFFF` surface, `#E2E8F0` border, `#0F172A` heading, `#334155` body, `#64748B` muted, `#2563EB` primary, `#1D4ED8` primary hover, `#1E3A8A` brand dark, `#EFF6FF` primary soft.
  - **Midnight Dark Mode (`[data-theme="dark"]`):** `#10141D` canvas, `#1B2332` surface, `#222D3D` subtle, `#303C4E` border, `#F5F7FC` heading, `#D0D7E2` body, `#929FB2` muted, `#4B83F5` primary, `#6798FF` primary hover, `#294F9E` brand dark.
  - **Semantic Accents:** Success (`#16A34A` / `#36C98F`), Warning (`#D97706` / `#F0B44D`), Error (`#DC2626` / `#F16C75`), Info (`#0284C7` / `#54B8EA`).
- Prevent horizontal overflow on all screen sizes.
- Preserve the existing TETRAVATE visual identity; do not redesign layouts unnecessarily.

---

## 5. Git & CI/CD Workflow Rules

- **Branches:** `main` (production-ready), `feature/*`, `fix/*`, `hotfix/*`.
- **Conventional Commits:** `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`, `ci:`.
- Never force-push to `main` or merge failing CI checks.
- Run local lint/syntax checks, automated tests (`npm --prefix tetravate-lms/backend test`), and production build (`npm --prefix tetravate-lms/frontend run build`) before pushing.

---

## 6. Mandatory Completion Report

Every agent must conclude its final response with verified facts covering:
1. What was changed and which files were modified.
2. Which modules were affected.
3. Whether database migrations were required.
4. Which tests, lint checks, and builds were executed and their actual results.
5. Any remaining issues or deployment considerations.

**Never claim something works or passes without actually running and observing it.**
