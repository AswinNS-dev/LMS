# TETRAVATE LMS

**A Multi-Tenant Learning Management System**

TETRAVATE is a multi-tenant Learning Management System (LMS) designed to help educational institutions and organizations manage learning, courses, instructors, learners, and academic activities through a centralized platform.

The platform provides separate workspaces for platform administrators, organization administrators, instructors, and learners, with role-based access and organization-level data isolation.

---

## Project Overview

TETRAVATE LMS is being developed as a modular platform with four primary modules:

| Module | Description |
|---|---|
| **Platform Admin** | Manages the overall platform, organizations, subscriptions, users, and system-level operations. |
| **Organization** | Enables organizations to manage their users, instructors, learners, courses, and academic activities. |
| **Instructor** | Allows instructors to manage courses, learning materials, assignments, assessments, and learners. |
| **Learner** | Provides learners with access to courses, learning materials, assignments, assessments, and learning progress. |

### Core Objectives

- Provide a centralized learning management platform.
- Support multiple organizations within a single platform.
- Maintain secure organization-level data isolation.
- Provide role-based access to platform features.
- Simplify course and learning management.
- Build a scalable foundation for future enhancements.

---

## Technology Stack

TETRAVATE LMS uses commonly adopted web technologies.

### Frontend

| Technology | Purpose |
|---|---|
| React 18 | User interface development |
| JavaScript (ES Modules) | Frontend programming language |
| React Router DOM 6 | Client-side routing |
| Vite 5 | Development server and build tool |
| Lucide React | Icon library |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js 4 | Backend framework |
| JavaScript (ES Modules) | Backend programming language |
| REST APIs | Frontend-backend communication |
| `pg` | PostgreSQL database client |
| `cors` | Cross-origin resource sharing |
| `dotenv` | Environment variable management |

### Database

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational database |
| pgcrypto | UUID generation |
| `gen_random_uuid()` | UUID primary key generation |

The application uses the PostgreSQL `pg` package with parameterized SQL queries. No ORM is used.

### Authentication & Security

- Password hashing using Node.js `scrypt`.
- Signed JSON Web Tokens (JWT) using HS256.
- Role-Based Access Control (RBAC).
- Organization-level data isolation.
- Protected API endpoints.
- Environment-based configuration.

---

## System Architecture

TETRAVATE follows a modular monolithic architecture.

The application consists of:

- One React frontend application.
- One Node.js and Express backend application.
- One PostgreSQL database.
- Four independent functional modules.
- Shared authentication, authorization, and tenant-isolation infrastructure.

Each module maintains its own components, pages, routes, controllers, and business logic wherever applicable.

Shared functionality is maintained centrally to ensure consistency and reduce duplication.

---

## Project Structure

The following represents the intended modular project organization. Individual files and modules may evolve during development.

```text
tetravate-lms/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   └── ui/
│   │   ├── layouts/
│   │   ├── modules/
│   │   │   ├── admin/
│   │   │   ├── organization/
│   │   │   ├── instructor/
│   │   │   └── learner/
│   │   ├── navigation/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── modules/
│   │   ├── admin/
│   │   ├── organization/
│   │   ├── instructor/
│   │   └── learner/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── database/
│   ├── schema/
│   ├── migrations/
│   └── seeds/
│
├── docs/
│   ├── ARCHITECTURE.md
│   └── development-guidelines/
│
├── .gitignore
├── package.json
└── README.md
```

---

## Multi-Tenant Architecture

TETRAVATE is designed to support multiple organizations within a shared application and database.

Each organization operates within its own logical workspace.

### Tenant Isolation

- Organization-owned records are associated with an `organization_id`.
- Backend services validate organization context before accessing tenant-owned data.
- Users can access only the data permitted by their role and organization membership.
- API authorization is enforced on the backend.
- Frontend route protection is not treated as a replacement for backend authorization.

### User Roles

| Role | Access Scope |
|---|---|
| PLATFORM_ADMIN | Platform-wide administration |
| ORG_ADMIN | Organization-level administration |
| INSTRUCTOR | Assigned teaching and learning activities |
| LEARNER | Enrolled learning activities |

---

## API Architecture

The backend exposes REST API endpoints under the following base path:

```text
/api/v1
```

The API follows a consistent JSON response structure.

Example:

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}
```

Error responses should follow the same standard response conventions.

---

## Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Install the following before starting:

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd tetravate-lms
```

### 2. Install Dependencies

Install root dependencies if your root `package.json` defines them.

Install frontend dependencies:

```bash
cd frontend
npm install
```

Install backend dependencies:

```bash
cd ../backend
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend directory using `.env.example` as a reference.

Example configuration:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/tetravate_lms
JWT_SECRET=your_secure_secret
```

Use secure values for production environments. Never commit `.env` files or production secrets to Git.

### 4. Configure PostgreSQL

Create the project database:

```sql
CREATE DATABASE tetravate_lms;
```

Enable the required extension:

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

Apply the SQL schema and migrations in the appropriate order.

### 5. Start the Backend

```bash
cd backend
npm run dev
```

The backend development server is configured to run using Node.js watch mode, subject to the scripts defined in `backend/package.json`.

### 6. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

The Vite development server runs at:

```text
http://localhost:5173
```

The frontend development configuration proxies `/api` requests to:

```text
http://localhost:5000
```

---

## Development Guidelines

To maintain consistency and avoid conflicts during parallel development:

- Develop each module within its designated module directory.
- Use feature branches for individual development tasks.
- Avoid directly pushing changes to the `main` branch.
- Submit changes through pull requests.
- Coordinate modifications to shared components and infrastructure.
- Follow consistent naming conventions.
- Use parameterized SQL queries for database operations.
- Keep sensitive configuration in environment variables.
- Ensure backend authorization for protected operations.

### Branch Naming Convention

```text
main
│
├── feature/admin
├── feature/organization
├── feature/instructor
└── feature/learner
```

Each feature branch should be synchronized with `main` and merged through an approved pull request.

---

## Version 1.0 Scope

The first version focuses on establishing the core LMS foundation.

### Primary Development Areas

- Platform administration.
- Organization management.
- Instructor management.
- Learner management.
- Course management.
- Learning material management.
- Assignments and assessments.
- Authentication and authorization.
- Multi-tenant data isolation.

### Future Enhancements

Advanced AI capabilities and other extended features are planned for future releases.

AI integrations identified as M11–M12 are outside the current V1.0 scope.

---

## Security Considerations

Security is an important part of the TETRAVATE architecture.

The application follows these principles:

- Passwords are stored as salted hashes using `scrypt`, never as plain text.
- JWT signatures are verified by the backend.
- Protected routes use authentication and authorization middleware.
- Role permissions are validated on the server.
- Tenant-owned records are accessed within the authorized organization context.
- Database queries use parameterized SQL to reduce SQL injection risks.
- Environment variables are used for sensitive configuration.

Production deployment should additionally include HTTPS, secure token handling, appropriate token expiration and revocation strategies, rate limiting, input validation, and secure database credentials.

---

## Future Roadmap

TETRAVATE will evolve through future releases with improvements to learning management, platform administration, analytics, automation, and AI-powered capabilities.

The architecture is intended to support these enhancements without requiring the platform to be divided into separate applications.

---

## License


## AI-Assisted Development Guidelines

TETRAVATE LMS may be developed with the assistance of AI coding tools such as ChatGPT, Cursor, Claude, Gemini, and GitHub Copilot.

Any AI assistant working on this project must follow the existing project architecture, technology stack, coding standards, and development conventions.

### 1. Follow the Existing Technology Stack

- Frontend: React 18 with JavaScript (ES Modules).
- Routing: React Router DOM.
- Build tool: Vite.
- Icons: Lucide React.
- Backend: Node.js with Express.js.
- Database: PostgreSQL using the `pg` package.
- API communication: REST APIs.
- Authentication: JWT using HS256.
- Password hashing: Node.js `scrypt`.

Do not introduce alternative frameworks, programming languages, ORMs, or unnecessary libraries without explicit approval.

### 2. Respect the Project Architecture

- Follow the existing folder structure.
- Maintain the modular monolithic architecture.
- Keep Platform Admin, Organization, Instructor, and Learner modules logically separated.
- Place module-specific functionality inside its designated module.
- Reuse shared components, utilities, middleware, and services where appropriate.
- Do not duplicate existing functionality.
- Do not restructure the project without approval.

### 3. Follow the Existing Design System

- Follow the approved TETRAVATE LMS design system.
- Maintain consistent colors, typography, spacing, components, and layouts.
- Use reusable React components.
- Ensure responsive layouts across desktop, tablet, and mobile.
- Avoid introducing unrelated visual styles or inconsistent UI patterns.
- Refer to existing design references and implemented screens before creating new UI.

### 4. Maintain Multi-Tenant Security

- Every organization-owned resource must respect organization-level data isolation.
- Use `organization_id` wherever required by the database design.
- Validate organization access on the backend.
- Enforce role-based permissions using the existing authorization middleware.
- Never rely only on frontend restrictions for access control.
- Prevent users from accessing resources belonging to unauthorized organizations.

### 5. Follow Backend and Database Standards

- Use Express.js routes, controllers, and services according to the existing backend structure.
- Use parameterized SQL queries for all database operations.
- Use the existing PostgreSQL connection and configuration.
- Follow the existing database schema and migration conventions.
- Do not create duplicate tables, columns, or relationships.
- Validate incoming request data.
- Follow the established API response and error-handling conventions.

### 6. Follow Authentication and Authorization Rules

- Reuse the existing authentication implementation.
- Do not create a separate authentication system for individual modules.
- Verify JWT tokens through the existing middleware.
- Apply the correct role permissions to protected endpoints.
- Never expose passwords, JWT secrets, or sensitive configuration values.

### 7. Avoid Unnecessary Changes

- Do not modify files outside the requested scope unless necessary.
- Do not overwrite existing working functionality.
- Do not modify shared components or global configurations without considering their impact on other modules.
- Do not install additional dependencies without a valid reason.
- Do not generate placeholder implementations when actual functionality is requested.

### 8. Development and Testing Expectations

Before implementing a feature:

1. Inspect the existing project structure.
2. Read the relevant source files.
3. Understand existing components, APIs, database tables, and dependencies.
4. Identify reusable functionality.
5. Implement the feature within the appropriate module.
6. Test the affected functionality.
7. Check for regressions in related modules.

After implementation:

- Summarize the files created and modified.
- Explain the functionality implemented.
- Identify any dependencies added.
- Mention database migrations or configuration changes.
- Report tests performed and any known limitations.

### 9. Important AI Instructions

**An AI assistant must act as a developer working within an existing project, not as a tool creating an entirely new project from scratch.**

- Inspect before modifying.
- Reuse before creating.
- Follow existing conventions before introducing new ones.
- Preserve existing functionality.
- Prioritize maintainable, secure, and production-conscious code.
- Ask for clarification when requirements conflict with the existing architecture.
- Never assume that a feature, API, table, or component exists without verifying it in the repository.

**These guidelines apply to all AI-assisted development activities within the TETRAVATE LMS repository.**

The licensing terms for this project have not yet been specified.

---

**TETRAVATE LMS — Empowering organizations to manage and deliver learning through one unified platform.**
