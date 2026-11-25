# TETRAVATE LMS V1.0 Architecture Documentation

## Overview
TETRAVATE LMS uses a straightforward client-server architecture:

**React Frontend (Vite + React Router)** → **Express.js REST API (Node.js)** → **PostgreSQL (`pg`)**

## Folder Layout
```text
tetravate-lms/
├── frontend/    # React + JavaScript + Vite
├── backend/     # Node.js + Express.js + JavaScript + pg
├── database/    # PostgreSQL SQL schema scripts
└── docs/        # System documentation
```

## Communication Protocol
- **Development Proxy**: Vite (`http://localhost:5173`) proxies `/api` requests to the Express backend (`http://localhost:5000`).
- **Standard JSON Response Envelope**:
  ```json
  {
    "success": true,
    "message": "Operation successful",
    "data": {},
    "error": null,
    "timestamp": "2026-11-25T16:30:00.000Z"
  }
  ```

## Security & Multi-Tenant Isolation
- **Authentication**: Passwords are salted and hashed with `scrypt`; sessions use signed HS256 JWT tokens.
- **Role-Based Authorization (RBAC)**: `PLATFORM_ADMIN`, `ORG_ADMIN`, `INSTRUCTOR`, and `LEARNER` roles enforced via `authorizeRoles(...)` middleware.
- **Tenant Partitioning**: Every user, course, and enrollment belongs to an `organization_id`. Parameterized SQL queries (`$1`, `$2`, ...) filter by `req.user.organizationId` so tenants cannot access each other's data.
