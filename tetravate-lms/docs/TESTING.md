# TETRAVATE LMS — Testing Strategy & Commands

## 1. Test Framework & Isolation
The backend test suite uses Node.js's built-in **`node:test`** runner and **`node:assert/strict`** (zero external test dependencies).

All automated tests run against **`DEMO_DB_MODE=2`** (an isolated local SQLite3 replica at `backend/data/tetravate_demo_replica.db`) with `NODE_ENV=test` and ephemeral port `0`. **Tests never connect to or mutate the production Supabase database.**

## 2. Running Tests Locally
From `tetravate-lms/backend`:
```bash
npm test
```

## 3. Current Test Coverage
- **`tests/auth.test.js`**:
  - `GET /api/v1/health` startup & health check
  - `POST /api/v1/auth/login` validation (`400`) and invalid credentials (`401`)
  - Successful authentication for all 4 roles (`PLATFORM_ADMIN`, `ORG_ADMIN`, `INSTRUCTOR`, `LEARNER`)
  - Protected route enforcement (`401` unauthenticated, `403` wrong role)
- **`tests/lms-workflows.test.js`**:
  - Public course catalog (`GET /api/v1/courses`)
  - Organization Course CRUD (`POST` / `PATCH` / `DELETE` `/api/v1/organizations/courses`)
  - Organization, Platform Admin, and Learner dashboard data retrieval
