# TETRAVATE LMS — Project Structure

```text
LMS/
├── AGENTS.md                        # Permanent AI engineering & workflow rules
├── vercel.json                      # Root Vercel services & rewrite config
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions CI pipeline
└── tetravate-lms/
    ├── api/                         # Vercel serverless Express entrypoint
    ├── backend/
    │   ├── config/                  # env.js, db.js (PG + SQLite3 fallback), sqliteDb.js
    │   ├── controllers/             # Auth, Course, Enrollment, Health, Learner, Organization
    │   ├── middleware/              # authenticate, authorizeRoles, requireTenant, errorHandler
    │   ├── models/                  # Parameterized SQL queries (pg)
    │   ├── modules/                 # Self-contained backend modules (instructor, platform-admin)
    │   ├── routes/                  # Express API v1 routers
    │   ├── scripts/                 # lint.mjs (syntax verification)
    │   ├── services/                # Business logic layer
    │   ├── tests/                   # Automated node:test suites
    │   └── server.js                # Express app entrypoint
    ├── database/
    │   ├── schema/                  # Incremental SQL migrations (001–009)
    │   └── seed/                    # Development/QA seed scripts
    ├── docs/                        # Architecture, workflow, testing, deployment & module docs
    ├── frontend/
    │   ├── public/                  # Static assets
    │   ├── scripts/                 # lint.mjs (JSX/JS parse & no-TS check)
    │   └── src/
    │       ├── components/          # Shared Navbar, RequireRole, CourseList, etc.
    │       ├── hooks/               # useAuth, useApiHealth, useCourses
    │       ├── layouts/             # MainLayout
    │       ├── modules/             # Role portals: platform-admin, organization, instructor, learner
    │       ├── pages/               # LandingPage, LoginPage, RegisterOrganizationPage, NotFoundPage
    │       ├── routes/              # AppRoutes.jsx
    │       ├── services/            # api.js
    │       └── styles/              # index.css (TETRAVATE Design System tokens)
    └── scripts/
        └── dev-all.mjs              # Concurrent backend + frontend dev launcher
```
