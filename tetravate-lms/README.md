# TETRAVATE LMS (V1.0)

A simple, maintainable, multi-tenant Learning Management System built with **React**, **Vite**, **Node.js**, **Express.js**, and **PostgreSQL** (`pg`).

## Project Structure

```text
tetravate-lms/
│
├── frontend/                  # React + JavaScript + Vite + React Router DOM
│   ├── public/                # Static public assets
│   ├── src/
│   │   ├── assets/            # Images and icons
│   │   ├── components/        # Reusable UI components
│   │   ├── layouts/           # Page layout wrappers
│   │   ├── pages/             # Route views (Dashboard, Courses, Organization, Login)
│   │   ├── modules/           # LMS module definitions (M01-M15)
│   │   ├── routes/            # React Router route configuration
│   │   ├── services/          # Fetch API client
│   │   ├── hooks/             # Custom React hooks (useAuth, useApiHealth, useCourses)
│   │   └── styles/            # Global CSS styles
│   ├── package.json
│   └── vite.config.js
│
├── backend/                   # Node.js + Express.js + JavaScript REST API
│   ├── config/                # Environment & PostgreSQL pool configuration
│   ├── controllers/           # Route request/response handlers
│   ├── routes/                # Express REST API routers
│   ├── middleware/            # Auth, RBAC, tenant isolation, logging, error handling
│   ├── models/                # Parameterized SQL queries using pg
│   ├── services/              # Business logic layer
│   ├── utils/                 # Password hashing, JWT helpers, logger, response helper
│   ├── server.js              # Express app entrypoint
│   ├── package.json
│   └── .env                   # Environment variables (see .env.example)
│
├── database/
│   └── schema/                # PostgreSQL DDL & optional seed SQL scripts
│
├── docs/                      # Architecture documentation
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- **Node.js** (v18+ or v20+)
- **PostgreSQL** (v14+)

## Setup Instructions

### 1. Database Setup (PostgreSQL)

Create a PostgreSQL database named `tetravate_lms` and run the schema scripts:

```bash
psql -U postgres -c "CREATE DATABASE tetravate_lms;"
psql -U postgres -d tetravate_lms -f database/schema/001_initial_schema.sql
psql -U postgres -d tetravate_lms -f database/schema/002_seed_data.sql
psql -U postgres -d tetravate_lms -f database/schema/003_instructor_course_content.sql
psql -U postgres -d tetravate_lms -f database/schema/004_instructor_assignments.sql
psql -U postgres -d tetravate_lms -f database/schema/005_instructor_assessments.sql
psql -U postgres -d tetravate_lms -f database/schema/006_instructor_teaching_operations.sql
psql -U postgres -d tetravate_lms -f database/schema/007_organization_module_extensions.sql
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Configure `backend/.env` (a default `.env` and `.env.example` are provided):

```env
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:5173
API_PREFIX=/api/v1
DATABASE_URL=postgresql://postgres:postgrespassword@localhost:5432/tetravate_lms
JWT_SECRET=tetravate-lms-dev-secret-change-in-production
```

Start the backend independently:

```bash
npm run dev
```

Backend runs at: `http://localhost:5000`

### 3. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173` (proxies `/api` requests to `http://localhost:5000`).

## Core API Endpoints

- `GET /api/v1/health` — Backend & PostgreSQL connectivity status
- `POST /api/v1/auth/register` — Register a user & organization workspace
- `POST /api/v1/auth/login` — Authenticate and receive a JWT token
- `GET /api/v1/auth/me` — Get the authenticated user and organization
- `GET /api/v1/courses` — List courses (tenant-scoped when authenticated)
- `POST /api/v1/courses` — Create a course (`PLATFORM_ADMIN`, `ORG_ADMIN`, `INSTRUCTOR`)
- `GET /api/v1/organizations/current` — Get current tenant organization
- `GET /api/v1/organizations/members` — List organization members (`PLATFORM_ADMIN`, `ORG_ADMIN`)
- `GET /api/v1/enrollments/me` — List current user's enrollments
- `POST /api/v1/enrollments` — Enroll in a course within the user's organization
