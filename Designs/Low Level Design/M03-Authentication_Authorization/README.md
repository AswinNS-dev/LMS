# M03 — Authentication & Authorization
## Low-Level Design (LLD)

**Project:** TETRAVATE Learning Management System (LMS)  
**Module ID:** M03  
**Module Name:** Authentication & Authorization  
**Document Type:** Low-Level Design  
**Version:** 1.0  
**Status:** Draft — Pending Technical Review

---

# Table of Contents

1. [Overview](#1-overview)
2. [Objectives](#2-objectives)
3. [Module Scope and Responsibilities](#3-module-scope-and-responsibilities)
4. [Technical Architecture](#4-technical-architecture)
5. [Component Design](#5-component-design)
6. [Database Design](#6-database-design)
7. [API Design](#7-api-design)
8. [Authentication Workflow](#8-authentication-workflow)
9. [Authorization Workflow](#9-authorization-workflow)
10. [Security Design](#10-security-design)
11. [Business Rules](#11-business-rules)
12. [Error Handling](#12-error-handling)
13. [Testing Plan](#13-testing-plan)
14. [Definition of Done](#14-definition-of-done)
15. [Pending Decisions](#15-pending-decisions)
16. [Review and Approval](#16-review-and-approval)

---

# 1. Overview

The Authentication & Authorization module manages secure access to the TETRAVATE LMS.

It verifies the identity of users before allowing them to access the platform and determines what actions they are permitted to perform.

The module acts as the security layer between users and the LMS modules.

### 1.1 Purpose

- Authenticate users through supported login methods.
- Manage user sessions and access tokens.
- Verify user permissions before allowing protected operations.
- Support role-based access control (RBAC).
- Protect APIs and resources from unauthorized access.
- Support password recovery and credential management.
- Manage logout, token expiration, and session invalidation.

### 1.2 High-Level Concept

Authentication answers:

**Who are you?**

Authorization answers:

**What are you allowed to access or perform?**

Example:

A user successfully logs in as an Organization Admin. Authentication verifies the user's identity. Authorization determines whether the user can manage organization settings, create courses, or access administrative features.

---

# 2. Objectives

The primary objectives of M03 are:

1. Provide secure login and logout functionality.
2. Verify user credentials.
3. Issue and validate access tokens.
4. Manage refresh tokens and sessions.
5. Implement role-based access control.
6. Support permission-based API protection.
7. Handle password reset and password change.
8. Prevent unauthorized access to protected resources.
9. Support organization-level access restrictions.
10. Maintain security-related authentication logs.

---

# 3. Module Scope and Responsibilities

### 3.1 Responsibilities

| Functionality | Description |
|---|---|
| Login | Verify user credentials and authenticate users |
| Logout | Invalidate the user's active session or refresh token |
| Token Management | Generate, validate, refresh, and revoke tokens |
| Session Management | Maintain active sessions and session metadata |
| Password Management | Handle password change and reset |
| Role-Based Access | Determine permissions based on assigned roles |
| Permission Management | Check whether users can perform specific actions |
| Access Control | Protect APIs and restricted resources |
| Authentication Logs | Record login, logout, and security events |
| Account Security | Handle failed login attempts and account lockout policies |

### 3.2 Module Ownership

| Module | Responsibility |
|---|---|
| M01 — Platform Administration | Platform-wide security configuration and operational policies |
| M02 — Organization / Tenant Management | Organization information and tenant lifecycle |
| M03 — Authentication & Authorization | Authentication, tokens, sessions, roles, permissions, and access checks |
| M04 — User Management | User profiles, account records, and user lifecycle |
| M05 — Course Management | Course-related operations |
| M06 — Learning Content Management | Learning materials and content |
| M07 — Enrollment Management | Course enrollment |
| M08 — Learning Progress Management | Learner progress |

**Important separation:**

M03 handles identity verification and access control. M04 owns user account and profile management.

M03 may read user account information from M04, but it should not independently maintain duplicate user profile records.

### 3.3 Out of Scope

The following are not owned by M03:

- Creating and managing complete user profiles.
- Managing organization details.
- Creating courses and learning materials.
- Managing enrollments.
- Managing assessments and grades.
- Managing AI-powered learning features.

These responsibilities belong to their respective modules.

---

# 4. Technical Architecture

### 4.1 Proposed Technology Stack

| Layer | Proposed Technology | Purpose |
|---|---|---|
| Frontend | React.js | Login and access-related interfaces |
| Backend | Node.js with Express.js | Authentication and authorization APIs |
| Database | PostgreSQL | Roles, permissions, sessions, and security records |
| Password Hashing | Argon2id or bcrypt | Secure password storage |
| Token Management | JWT | Access-token generation and validation |
| Refresh Token Storage | PostgreSQL | Secure session and refresh-token management |
| API Security | Authentication Middleware | Protect restricted endpoints |
| Validation | Zod / Joi | Validate incoming requests |
| Logging | Application Logger | Record authentication and security events |

*The technologies above are proposed and must be confirmed against the final project technology decisions.*

### 4.2 Architecture Diagram

```mermaid
flowchart TD
    A[User] --> B[Frontend - React]
    B --> C[Authentication API]
    C --> D[Authentication Middleware]
    D --> E[Authentication Service]
    E --> F[User Repository - M04]
    E --> G[Password Verification]
    E --> H[Token Service]
    H --> I[Session Repository]
    I --> J[(PostgreSQL)]

    B --> K[Protected API Request]
    K --> L[Token Validation Middleware]
    L --> M[Authorization Middleware]
    M --> N[Permission Service]
    N --> O[Role and Permission Repository]
    O --> J
    M --> P[Requested LMS Module]
```

### 4.3 Authentication Strategy

The proposed authentication mechanism uses:

- Email and password authentication.
- Short-lived JWT access tokens.
- Refresh tokens for session renewal.
- Server-side refresh-token/session records.
- Password hashing using Argon2id or bcrypt.

The access token should contain only the claims needed for authentication and authorization, such as:

- User ID (`sub`)
- Organization ID, when applicable (`org_id`)
- Token issuer (`iss`)
- Token audience (`aud`)
- Token expiration (`exp`)
- Token issued time (`iat`)
- Token identifier (`jti`)

Avoid storing passwords, password hashes, or sensitive personal information inside JWT payloads.

### 4.4 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── authentication/
│       │
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── password.controller.js
│       │   ├── session.controller.js
│       │   └── role.controller.js
│       │
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── token.service.js
│       │   ├── password.service.js
│       │   ├── session.service.js
│       │   ├── authorization.service.js
│       │   └── permission.service.js
│       │
│       ├── repositories/
│       │   ├── session.repository.js
│       │   ├── refresh-token.repository.js
│       │   ├── role.repository.js
│       │   ├── permission.repository.js
│       │   └── login-attempt.repository.js
│       │
│       ├── middleware/
│       │   ├── authenticate.middleware.js
│       │   ├── authorize.middleware.js
│       │   ├── permission.middleware.js
│       │   └── rate-limit.middleware.js
│       │
│       ├── validators/
│       │   ├── login.validator.js
│       │   ├── password.validator.js
│       │   └── role.validator.js
│       │
│       └── routes/
│           ├── auth.routes.js
│           ├── password.routes.js
│           ├── session.routes.js
│           └── role.routes.js
│
└── shared/
    ├── database/
    ├── middleware/
    └── utils/
```

---

# 5. Component Design

### 5.1 Authentication Components

| Component | Responsibility |
|---|---|
| Auth Controller | Receives authentication requests |
| Auth Service | Executes login and logout business logic |
| Password Service | Verifies and securely hashes passwords |
| Token Service | Generates and validates tokens |
| Session Service | Manages active sessions |
| Authentication Middleware | Verifies the identity of incoming requests |
| Authorization Middleware | Checks role-based access |
| Permission Service | Evaluates specific permissions |
| Role Repository | Retrieves role information |
| Permission Repository | Retrieves permission information |

### 5.2 Component Interaction

```mermaid
flowchart TD
    A[Client Request] --> B[Auth Controller]
    B --> C[Auth Service]
    C --> D[User Repository - M04]
    C --> E[Password Service]
    C --> F[Token Service]
    F --> G[Session Service]
    G --> H[Session Repository]
    H --> I[(Database)]

    J[Protected Request] --> K[Authentication Middleware]
    K --> L[Token Service]
    L --> M[Authorization Middleware]
    M --> N[Permission Service]
    N --> O[Role Repository]
    N --> P[Permission Repository]
    O --> I
    P --> I
```

---

# 6. Database Design

M03 maintains authentication and access-control data. User profile information remains under M04.

### 6.1 Proposed Database Tables

| Table | Purpose |
|---|---|
| `roles` | Stores available roles |
| `permissions` | Stores available system permissions |
| `user_roles` | Maps users to assigned roles |
| `role_permissions` | Maps roles to permissions |
| `user_sessions` | Stores active and historical session records |
| `refresh_tokens` | Stores hashed refresh-token records |
| `password_reset_tokens` | Stores password-reset token records |
| `login_attempts` | Tracks authentication attempts |

### 6.2 Table: roles

Stores the roles available within the LMS.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique role ID |
| organization_id | UUID | Nullable | Organization scope; null for platform-wide roles |
| name | VARCHAR(100) | NOT NULL | Role name |
| code | VARCHAR(100) | NOT NULL | Unique role identifier within its scope |
| description | TEXT | Nullable | Role description |
| is_system_role | BOOLEAN | DEFAULT FALSE | Identifies protected system roles |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

**Example roles:**

- Platform Admin
- Organization Admin
- Instructor
- Learner

The final role list must be confirmed with the product requirements.

### 6.3 Table: permissions

Stores individual actions that users may be allowed to perform.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique permission ID |
| name | VARCHAR(150) | NOT NULL | Permission name |
| code | VARCHAR(150) | UNIQUE | Permission identifier |
| module | VARCHAR(100) | NOT NULL | Related LMS module |
| description | TEXT | Nullable | Permission description |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |

**Example permissions:**

| Permission Code | Description |
|---|---|
| `course.create` | Create courses |
| `course.view` | View courses |
| `course.update` | Update courses |
| `course.delete` | Delete courses |
| `user.view` | View users |
| `user.create` | Create users |
| `user.update` | Update users |
| `enrollment.manage` | Manage enrollments |
| `assessment.create` | Create assessments |

Permissions should be defined by module and action rather than hardcoded separately into every API endpoint.

### 6.4 Table: user_roles

Maps users to their assigned roles.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique mapping ID |
| user_id | UUID | NOT NULL | User ID from M04 |
| role_id | UUID | FK | Role ID |
| organization_id | UUID | Nullable | Organization scope |
| assigned_by | UUID | Nullable | User who assigned the role |
| assigned_at | TIMESTAMP | NOT NULL | Assignment timestamp |
| expires_at | TIMESTAMP | Nullable | Optional role expiry |

**Constraints:**

- A user-role assignment must be unique within its organization scope.
- Organization-scoped assignments must belong to the same organization as the role.
- Role assignments must be validated against the user's organization membership in M04.
- Platform-wide roles must require privileged administrative approval.

### 6.5 Table: role_permissions

Maps permissions to roles.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique mapping ID |
| role_id | UUID | FK | Role ID |
| permission_id | UUID | FK | Permission ID |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |

A unique constraint should exist on `(role_id, permission_id)`.

### 6.6 Table: user_sessions

Stores information about authenticated user sessions.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Session ID |
| user_id | UUID | NOT NULL | User ID from M04 |
| organization_id | UUID | Nullable | Organization context |
| device_info | TEXT | Nullable | Device details |
| ip_address | INET | Nullable | Client IP address |
| user_agent | TEXT | Nullable | Browser information |
| status | VARCHAR(30) | NOT NULL | Active, Revoked, Expired |
| created_at | TIMESTAMP | NOT NULL | Session creation time |
| last_activity_at | TIMESTAMP | Nullable | Last activity |
| expires_at | TIMESTAMP | NOT NULL | Session expiry |
| revoked_at | TIMESTAMP | Nullable | Revocation timestamp |

### 6.7 Table: refresh_tokens

Stores hashed refresh-token records.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Token record ID |
| session_id | UUID | FK | Related session |
| token_hash | TEXT | NOT NULL | Hash of refresh token |
| expires_at | TIMESTAMP | NOT NULL | Expiry timestamp |
| revoked_at | TIMESTAMP | Nullable | Revocation timestamp |
| replaced_by_token_id | UUID | Nullable | Replacement token record |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |

**Security requirement:** Raw refresh tokens must never be stored in the database. Only their securely generated hashes should be persisted.

### 6.8 Table: password_reset_tokens

Stores password-reset token records.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Reset record ID |
| user_id | UUID | NOT NULL | User ID from M04 |
| token_hash | TEXT | NOT NULL | Hashed reset token |
| expires_at | TIMESTAMP | NOT NULL | Token expiry |
| used_at | TIMESTAMP | Nullable | Token usage time |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |

### 6.9 Table: login_attempts

Tracks authentication attempts for security and rate-limiting purposes.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Attempt ID |
| user_id | UUID | Nullable | User ID, if identified |
| email_identifier | VARCHAR(255) | Nullable | Normalized login identifier |
| ip_address | INET | Nullable | Request IP |
| success | BOOLEAN | NOT NULL | Attempt result |
| failure_reason | VARCHAR(100) | Nullable | Failure category |
| attempted_at | TIMESTAMP | NOT NULL | Attempt timestamp |

Avoid storing submitted passwords or raw authentication secrets in this table.

### 6.10 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : contains
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : included
    USERS ||--o{ USER_SESSIONS : creates
    USER_SESSIONS ||--o{ REFRESH_TOKENS : maintains
    USERS ||--o{ PASSWORD_RESET_TOKENS : requests
    USERS ||--o{ LOGIN_ATTEMPTS : performs

    USERS {
        uuid id PK
    }

    ROLES {
        uuid id PK
        uuid organization_id
        string name
        string code
    }

    PERMISSIONS {
        uuid id PK
        string name
        string code
        string module
    }

    USER_ROLES {
        uuid id PK
        uuid user_id FK
        uuid role_id FK
        uuid organization_id
    }

    ROLE_PERMISSIONS {
        uuid id PK
        uuid role_id FK
        uuid permission_id FK
    }

    USER_SESSIONS {
        uuid id PK
        uuid user_id FK
        string status
        timestamp expires_at
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid session_id FK
        string token_hash
        timestamp expires_at
    }

    PASSWORD_RESET_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash
        timestamp expires_at
    }

    LOGIN_ATTEMPTS {
        uuid id PK
        uuid user_id
        boolean success
        timestamp attempted_at
    }
```

**Note:** `USERS` represents the user entity owned by M04. It is shown in the ER diagram to explain the logical relationship; M03 should not create a duplicate users table.

### 6.11 Database Indexes and Constraints

Recommended indexes:

- `user_roles(user_id, organization_id)`
- `user_roles(role_id)`
- `role_permissions(role_id, permission_id)` — unique
- `permissions(code)` — unique
- `user_sessions(user_id, status)`
- `user_sessions(expires_at)`
- `refresh_tokens(session_id)`
- `refresh_tokens(token_hash)` — unique
- `password_reset_tokens(token_hash)` — unique
- `login_attempts(email_identifier, attempted_at)`
- `login_attempts(ip_address, attempted_at)`

Use foreign keys wherever the referenced entity is managed within the same database. For M04-owned user records, agree on database-level relationships and deletion behavior with the M04 implementation.

---

# 7. API Design

All authentication APIs should use HTTPS.

### 7.1 Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate user |
| POST | `/api/v1/auth/logout` | Log out current session |
| POST | `/api/v1/auth/refresh` | Renew access token |
| GET | `/api/v1/auth/me` | Get authenticated user context |
| GET | `/api/v1/auth/sessions` | List current user's sessions |
| DELETE | `/api/v1/auth/sessions/:sessionId` | Revoke a session |

### 7.2 Password APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/password/forgot` | Request password reset |
| POST | `/api/v1/auth/password/reset` | Reset password using a valid token |
| POST | `/api/v1/auth/password/change` | Change password for authenticated user |

### 7.3 Role and Permission APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/roles` | List roles available in permitted scope |
| POST | `/api/v1/roles` | Create a role |
| GET | `/api/v1/roles/:roleId` | Get role details |
| PATCH | `/api/v1/roles/:roleId` | Update a role |
| DELETE | `/api/v1/roles/:roleId` | Remove a role, subject to assignment rules |
| GET | `/api/v1/permissions` | List available permissions |
| GET | `/api/v1/roles/:roleId/permissions` | List permissions assigned to a role |
| PUT | `/api/v1/roles/:roleId/permissions` | Replace role permission assignments |
| POST | `/api/v1/users/:userId/roles` | Assign a role to a user |
| DELETE | `/api/v1/users/:userId/roles/:roleId` | Remove a role assignment |

**Important:** Role-management endpoints must be restricted to authorized administrators. User-role assignment must also verify the target user's organization membership through M04.

### 7.4 Login API — Request

```json
{
  "email": "user@example.com",
  "password": "UserPassword123"
}
```

### 7.5 Login API — Successful Response

Example response when using secure, HTTP-only cookies for tokens:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user-uuid",
      "email": "user@example.com",
      "name": "Example User"
    },
    "session": {
      "id": "session-uuid",
      "expiresAt": "2026-11-10T10:00:00Z"
    }
  }
}
```

The access token and refresh token are delivered through appropriately configured secure cookies. Do not include raw refresh tokens in application logs.

### 7.6 Refresh Token API — Request

For a cookie-based implementation, the browser sends the refresh-token cookie automatically.

```http
POST /api/v1/auth/refresh
```

### 7.7 Authorization Failure Response

```json
{
  "success": false,
  "message": "You do not have permission to perform this action",
  "error": {
    "code": "FORBIDDEN",
    "status": 403
  }
}
```

### 7.8 API Response Standards

All APIs should follow a consistent response structure:

- `success`: Indicates whether the operation succeeded.
- `message`: Human-readable result.
- `data`: Response payload when successful.
- `error`: Error details when unsuccessful.

Never expose password hashes, reset-token hashes, refresh-token hashes, or sensitive internal authentication details in API responses.

---

# 8. Authentication Workflow

### 8.1 User Login Workflow

```mermaid
sequenceDiagram
    actor User
    participant UI as Frontend
    participant API as Auth API
    participant Auth as Auth Service
    participant M04 as User Management
    participant DB as Database
    participant Token as Token Service

    User->>UI: Enter email and password
    UI->>API: POST /auth/login
    API->>Auth: Validate login request
    Auth->>M04: Retrieve user account
    M04-->>Auth: User account details
    Auth->>Auth: Verify account eligibility
    Auth->>Auth: Verify password hash

    alt Credentials valid
        Auth->>Token: Generate access token
        Auth->>DB: Create session and refresh-token record
        Token-->>Auth: Tokens generated
        Auth-->>API: Authentication successful
        API-->>UI: Set secure cookies and return user context
        UI-->>User: Display LMS dashboard
    else Credentials invalid
        Auth->>DB: Record failed attempt
        Auth-->>API: Authentication failure
        API-->>UI: Generic login error
        UI-->>User: Display error message
    end
```

### 8.2 Login Processing Steps

1. User enters email and password.
2. Frontend sends login request.
3. Backend validates request fields.
4. Backend retrieves the account from M04.
5. Backend checks account eligibility and organization context.
6. Password service verifies the supplied password against the stored hash.
7. Authentication service checks applicable security policies.
8. Token service generates a short-lived access token.
9. Session service creates a session and refresh-token record.
10. Backend sets secure cookies and returns the authenticated user context.
11. Frontend redirects the user to the permitted dashboard.

### 8.3 Logout Workflow

1. User selects Logout.
2. Frontend calls the logout API.
3. Backend identifies the current session.
4. Backend revokes the refresh-token family or active refresh token.
5. Backend marks the session as revoked.
6. Backend clears authentication cookies.
7. Frontend redirects to the login page.

An already-issued stateless access token may remain cryptographically valid until expiry. If immediate access-token invalidation is required, implement a session-status or token-revocation check for protected requests.

### 8.4 Password Reset Workflow

```mermaid
flowchart TD
    A[User selects Forgot Password] --> B[Enter Registered Email]
    B --> C[Backend validates request]
    C --> D[Generate Random Reset Token]
    D --> E[Store Token Hash and Expiry]
    E --> F[Send Reset Link]
    F --> G[User Opens Reset Link]
    G --> H[Submit New Password]
    H --> I[Validate Token and Expiry]
    I --> J{Token Valid?}
    J -->|Yes| K[Update Password Through M04 Account Interface]
    K --> L[Mark Reset Token as Used]
    L --> M[Revoke Existing Sessions]
    M --> N[Display Success]
    J -->|No| O[Display Invalid or Expired Link]
```

The reset flow should return a generic response whether or not the supplied email is registered, preventing account enumeration.

---

# 9. Authorization Workflow

### 9.1 Role-Based Access Control (RBAC)

The system uses a role-based model in which users receive roles and roles receive permissions.

Example:

| Role | Example Permissions |
|---|---|
| Platform Admin | Manage platform-wide access and roles |
| Organization Admin | Manage permitted organization resources |
| Instructor | Manage assigned courses and learning activities |
| Learner | Access enrolled courses and learning activities |

The final role-permission matrix must be approved against the product requirements.

### 9.2 Authorization Flow

```mermaid
flowchart TD
    A[User Sends Protected Request] --> B[Authentication Middleware]
    B --> C{Valid Access Token?}
    C -->|No| D[401 Unauthorized]
    C -->|Yes| E[Extract User and Organization Context]
    E --> F[Authorization Middleware]
    F --> G[Retrieve Role and Permissions]
    G --> H{Required Permission Exists?}
    H -->|No| I[403 Forbidden]
    H -->|Yes| J[Validate Resource Ownership and Scope]
    J --> K{Access Within Scope?}
    K -->|No| I
    K -->|Yes| L[Execute Requested Operation]
```

### 9.3 Permission Checking Example

Suppose an instructor requests:

```http
POST /api/v1/courses
```

The backend should:

1. Verify the access token.
2. Identify the authenticated user.
3. Resolve the active organization context.
4. Retrieve applicable roles and permissions.
5. Check for `course.create`.
6. Check whether the user is allowed to create courses within that organization.
7. Allow or reject the operation.

**Important:** Hiding a button in the frontend is not authorization. Every protected backend operation must independently enforce permissions.

### 9.4 Organization-Level Authorization

TETRAVATE LMS supports organization-based access restrictions.

Authorization must consider:

- User identity.
- Assigned role.
- Permission.
- Active organization context.
- Organization membership.
- Resource ownership or scope.

A valid token alone does not authorize access to every organization.

For example, an Organization Admin belonging to Organization A must not be able to access Organization B's resources by changing an `organization_id` in the request.

The backend must derive and validate the permitted organization context using trusted authentication and M04 membership information.

---

# 10. Security Design

### 10.1 Password Security

- Hash passwords using Argon2id or bcrypt.
- Never store plain-text passwords.
- Never log submitted passwords.
- Apply password length and complexity rules approved by the product.
- Use secure password verification.
- Prevent password-reset token reuse.
- Avoid exposing whether an email account exists.

### 10.2 Token Security

- Use short-lived access tokens.
- Use cryptographically secure random refresh tokens.
- Store only hashed refresh tokens.
- Rotate refresh tokens on successful renewal.
- Detect refresh-token reuse and revoke the affected token family.
- Validate token issuer, audience, signature, and expiry.
- Never accept tokens from untrusted sources.

### 10.3 Cookie Security

For a browser-based application, prefer secure HTTP-only cookies where the frontend architecture permits.

Recommended cookie attributes:

| Attribute | Recommended Setting |
|---|---|
| HttpOnly | true |
| Secure | true in production |
| SameSite | Lax or Strict, based on application flow |
| Path | Restricted where possible |
| Domain | Restricted to the application domain |

Cookie-based authentication must also include appropriate CSRF protection.

### 10.4 Brute-Force Protection

- Rate-limit login requests.
- Track repeated failed attempts.
- Apply progressive delays or temporary lockouts.
- Avoid permanent account lockouts that attackers can exploit for denial of service.
- Monitor suspicious login activity.
- Apply limits by relevant identifiers, including IP and account.

### 10.5 API Security

- Enforce HTTPS.
- Validate and sanitize incoming data.
- Protect sensitive endpoints with authentication middleware.
- Enforce permission checks on the backend.
- Apply rate limits to login and password-reset endpoints.
- Use secure CORS configuration.
- Avoid returning sensitive internal error details.

### 10.6 Session Security

- Support session expiry.
- Support manual session revocation.
- Revoke sessions after password reset where appropriate.
- Rotate refresh tokens.
- Track session activity.
- Avoid unnecessarily exposing IP address and device metadata to users.

---

# 11. Business Rules

| ID | Business Rule |
|---|---|
| BR-01 | Only valid user accounts can authenticate |
| BR-02 | Passwords must never be stored in plain text |
| BR-03 | Access tokens must have a defined expiry |
| BR-04 | Refresh tokens must be securely stored as hashes |
| BR-05 | Expired or revoked sessions must not be renewed |
| BR-06 | Every protected API must enforce authentication |
| BR-07 | Authorization must be checked on the backend |
| BR-08 | Users may perform only actions permitted by their roles and permissions |
| BR-09 | Organization-scoped roles must not grant access outside their organization |
| BR-10 | Role assignment must be restricted to authorized administrators |
| BR-11 | Password-reset tokens must expire and be single-use |
| BR-12 | Failed login attempts must be recorded without storing passwords |
| BR-13 | Refresh-token rotation must be enforced |
| BR-14 | Revoked sessions must not be used to renew access |
| BR-15 | Platform-level permissions must be restricted to approved platform roles |
| BR-16 | User account and profile ownership remains with M04 |

---

# 12. Error Handling

### 12.1 Standard Error Codes

| HTTP Status | Error Code | Description |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid request data |
| 401 | `UNAUTHORIZED` | Missing or invalid authentication |
| 401 | `INVALID_CREDENTIALS` | Incorrect login credentials |
| 401 | `TOKEN_EXPIRED` | Access token has expired |
| 401 | `INVALID_REFRESH_TOKEN` | Refresh token is invalid or revoked |
| 403 | `FORBIDDEN` | User does not have required permission |
| 404 | `RESOURCE_NOT_FOUND` | Requested resource not found |
| 409 | `ROLE_CONFLICT` | Conflicting role assignment |
| 409 | `SESSION_REVOKED` | Session has been revoked |
| 422 | `INVALID_RESET_TOKEN` | Invalid or expired password-reset token |
| 429 | `TOO_MANY_REQUESTS` | Rate limit exceeded |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server error |

### 12.2 Error Handling Principles

- Return consistent error response formats.
- Never reveal passwords or token secrets.
- Use generic login errors to prevent account enumeration.
- Log internal details securely.
- Avoid exposing database queries or stack traces.
- Distinguish authentication failures from authorization failures.

---

# 13. Testing Plan

### 13.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Verify correct password | Password verification succeeds |
| Verify incorrect password | Password verification fails |
| Generate access token | Valid token is generated |
| Validate expired token | Token is rejected |
| Generate refresh token | Secure token is generated |
| Rotate refresh token | Previous token becomes unusable |
| Check user permission | Correct permission result |
| Check role assignment | Valid role mapping is created |
| Validate reset token | Valid token is accepted |
| Reuse reset token | Token is rejected |

### 13.2 Integration Testing

| Test Case | Expected Result |
|---|---|
| Login using valid credentials | User is authenticated |
| Login using invalid credentials | Login is rejected |
| Refresh valid session | New access token is issued |
| Logout active session | Session is revoked |
| Access protected endpoint | Valid token is required |
| Access endpoint without permission | Request is rejected |
| Reset password | Password is updated through M04 |
| Revoke another session | Only authorized session owner or administrator can revoke it |
| Access another organization's resource | Request is rejected |

### 13.3 Security Testing

- Brute-force login attempts.
- Expired-token usage.
- Refresh-token reuse.
- Unauthorized role assignment.
- Privilege escalation.
- Cross-organization access attempts.
- Session hijacking scenarios.
- CSRF protection for cookie-based authentication.
- XSS-related token exposure risks.
- Password-reset token replay.
- Account enumeration.
- Rate-limit bypass attempts.

### 13.4 Performance Testing

- Concurrent login requests.
- Concurrent token refresh requests.
- Permission-check latency.
- Session retrieval performance.
- High-volume authentication requests.

---

# 14. Definition of Done

M03 is considered complete when:

- [ ] Login functionality is implemented.
- [ ] Logout functionality is implemented.
- [ ] Access-token generation and validation work correctly.
- [ ] Refresh-token rotation is implemented.
- [ ] Session creation and revocation work correctly.
- [ ] Password change and reset workflows are implemented.
- [ ] Roles and permissions are stored and managed.
- [ ] Role-based access control is implemented.
- [ ] Permission middleware protects relevant APIs.
- [ ] Organization-level authorization is enforced.
- [ ] Security-related events are logged.
- [ ] Rate limiting is configured.
- [ ] Unit tests are completed.
- [ ] Integration tests are completed.
- [ ] Security tests are completed.
- [ ] API documentation is completed.
- [ ] Technical review is approved.

---

# 15. Pending Decisions

The following decisions must be confirmed before final implementation.

| ID | Decision | Options / Considerations | Status |
|---|---|---|---|
| PD-01 | Authentication method | Email/password, SSO, social login | Pending |
| PD-02 | Token strategy | JWT with refresh tokens or server-side sessions | Pending |
| PD-03 | Token storage | HTTP-only cookies or another secure approach | Pending |
| PD-04 | Access-token expiry | Short-lived configurable duration | Pending |
| PD-05 | Refresh-token expiry | Fixed or rolling expiry | Pending |
| PD-06 | Password hashing | Argon2id or bcrypt | Pending |
| PD-07 | RBAC structure | Fixed system roles or configurable roles | Pending |
| PD-08 | Permission granularity | Module-level or resource/action-level permissions | Pending |
| PD-09 | Organization role scope | Single or multiple organization memberships | Pending |
| PD-10 | MFA support | Required or optional for selected roles | Pending |
| PD-11 | Account lockout | Threshold, delay, and recovery policy | Pending |
| PD-12 | Password policy | Minimum length and other requirements | Pending |
| PD-13 | Session policy | Concurrent session limits and idle timeout | Pending |
| PD-14 | Audit integration | Centralized logging through M01 or dedicated security logs | Pending |
| PD-15 | User account integration | Exact M04 authentication interface and account-status fields | Pending |

---

# 16. Review and Approval

### 16.1 Review Checklist

| Review Area | Responsible Role | Status |
|---|---|---|
| Requirements validation | Product / Project Team | Pending |
| Authentication architecture | Backend Developer | Pending |
| Database design | Backend Developer / Database Reviewer | Pending |
| Frontend authentication flow | Frontend Developer | Pending |
| Authorization and tenant isolation | Backend Developer / Security Reviewer | Pending |
| API validation | Backend Developer | Pending |
| Security testing | QA / Security Reviewer | Pending |
| Final technical approval | Tech Lead | Pending |

### 16.2 Approval

| Role | Name | Approval | Date |
|---|---|---|---|
| Project Reviewer |  | Pending |  |
| Backend Reviewer |  | Pending |  |
| Frontend Reviewer |  | Pending |  |
| QA Reviewer |  | Pending |  |
| Technical Lead |  | Pending |  |

---

# End of Document

**M03 — Authentication & Authorization LLD**

**Next Module:** M04 — User Management
