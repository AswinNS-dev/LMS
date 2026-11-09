# M04 — User Management
## Low-Level Design (LLD)

**Project:** TETRAVATE Learning Management System (LMS)  
**Module ID:** M04  
**Module Name:** User Management  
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
8. [User Management Workflows](#8-user-management-workflows)
9. [Organization-Level User Management](#9-organization-level-user-management)
10. [Business Rules](#10-business-rules)
11. [Validation and Error Handling](#11-validation-and-error-handling)
12. [Testing Plan](#12-testing-plan)
13. [Definition of Done](#13-definition-of-done)
14. [Pending Decisions](#14-pending-decisions)
15. [Review and Approval](#15-review-and-approval)

---

# 1. Overview

The User Management module manages user accounts and user-related information within the TETRAVATE LMS.

It provides functionality to create, view, update, deactivate, and manage users across the platform.

Users may belong to different organizations and perform different responsibilities based on their assigned roles and permissions.

M04 acts as the central owner of user account records and user profile information. It integrates with M03 — Authentication & Authorization for login and access-control operations.

### 1.1 Purpose

- Create and manage user accounts.
- Maintain user profile information.
- Manage organization-user associations.
- Support different user types such as Platform Admin, Organization Admin, Instructor, and Learner.
- Support bulk user creation and import where required.
- Manage user account status.
- Provide user search, filtering, and pagination.
- Integrate with authentication and authorization services.
- Maintain user activity and account-related history.

### 1.2 High-Level Concept

The User Management module is responsible for maintaining information about people who use the LMS.

For example:

An Organization Admin can create an Instructor account and associate that instructor with their organization. The instructor can then log in through M03 and access permitted LMS features.

M04 manages the account and profile. M03 verifies the user's identity and determines what the user is allowed to access.

---

# 2. Objectives

The primary objectives of M04 are:

1. Create and maintain user accounts.
2. Store user profile details.
3. Associate users with organizations.
4. Manage user account statuses.
5. Support user search and filtering.
6. Support user profile updates.
7. Provide user information to other LMS modules.
8. Support bulk user import where required.
9. Maintain user creation and modification history.
10. Ensure organization-level user data isolation.
11. Integrate with M03 for authentication and role assignment.
12. Support user deactivation and reactivation.

---

# 3. Module Scope and Responsibilities

### 3.1 Responsibilities

| Functionality | Description |
|---|---|
| User Creation | Create new user accounts |
| User Profile | Store personal and professional details |
| User Listing | Display users with search and filters |
| User Details | Retrieve individual user information |
| User Update | Update profile information |
| User Status | Activate, deactivate, or suspend accounts |
| Organization Association | Associate users with one or more organizations |
| User Search | Search using name, email, or other supported fields |
| Bulk Import | Import multiple users through supported formats |
| User History | Maintain account-related history |
| User Export | Export user information when permitted |
| User Integration | Provide user information to other LMS modules |

### 3.2 User Types

The following are proposed user categories.

| User Type | Description |
|---|---|
| Platform Admin | Manages users across the platform |
| Organization Admin | Manages users within their organization |
| Instructor | Creates or delivers learning activities where permitted |
| Learner | Accesses enrolled learning content |
| Other Staff | Additional organization-specific users, if required |

**Important:** User type and role are not necessarily the same thing.

A user is an account or identity. A role defines the user's permissions through M03.

For example, a user may be an Instructor in Organization A and a Learner in Organization B, provided the product supports multiple memberships.

### 3.3 Module Ownership

| Module | Responsibility |
|---|---|
| M01 — Platform Administration | Platform-wide administration |
| M02 — Organization / Tenant Management | Organization and tenant information |
| M03 — Authentication & Authorization | Login, tokens, sessions, roles, and permissions |
| M04 — User Management | User accounts, profiles, and organization memberships |
| M05 — Course Management | Course creation and management |
| M06 — Learning Content Management | Learning materials and content |
| M07 — Enrollment Management | Course enrollment |
| M08 — Learning Progress Management | Learner progress |

### 3.4 Out of Scope

The following are not owned by M04:

- Password verification and login.
- Token generation and validation.
- Role and permission enforcement.
- Organization creation and lifecycle.
- Course creation and management.
- Course enrollment.
- Learning progress tracking.
- Assessment and grading.

These responsibilities belong to their respective modules.

---

# 4. Technical Architecture

### 4.1 Proposed Technology Stack

| Layer | Proposed Technology | Purpose |
|---|---|---|
| Frontend | React.js | User management interfaces |
| Backend | Node.js with Express.js | User management APIs |
| Database | PostgreSQL | User and membership records |
| File Storage | S3-compatible storage | Profile pictures and import files |
| Validation | Zod / Joi | Request validation |
| Authentication | M03 | Verify user identity |
| Authorization | M03 | Check permissions |
| Logging | Application Logger | Track user management activities |
| Import Processing | Background Job Queue | Process bulk user imports |

*The technologies are proposed and should be aligned with the final project technology decisions.*

### 4.2 Architecture Diagram

```mermaid
flowchart TD
    A[Platform Admin / Organization Admin] --> B[Frontend - React]
    B --> C[User Management API]
    C --> D[Authentication Middleware - M03]
    D --> E[Authorization Middleware - M03]
    E --> F[User Controller]
    F --> G[User Service]
    G --> H[User Repository]
    H --> I[(PostgreSQL)]

    G --> J[Organization Membership Service]
    J --> K[M02 Organization Management]

    G --> L[Authentication Integration]
    L --> M[M03 Authentication and Authorization]

    G --> N[File Storage Service]
    N --> O[Profile Pictures / Import Files]

    G --> P[Audit Logging]
    P --> Q[M01 Platform Administration]
```

### 4.3 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── user-management/
│       │
│       ├── controllers/
│       │   ├── user.controller.js
│       │   ├── profile.controller.js
│       │   ├── membership.controller.js
│       │   ├── user-import.controller.js
│       │   └── user-export.controller.js
│       │
│       ├── services/
│       │   ├── user.service.js
│       │   ├── profile.service.js
│       │   ├── membership.service.js
│       │   ├── user-status.service.js
│       │   ├── user-import.service.js
│       │   └── user-export.service.js
│       │
│       ├── repositories/
│       │   ├── user.repository.js
│       │   ├── membership.repository.js
│       │   ├── user-history.repository.js
│       │   └── import-job.repository.js
│       │
│       ├── validators/
│       │   ├── user-create.validator.js
│       │   ├── user-update.validator.js
│       │   ├── membership.validator.js
│       │   └── user-import.validator.js
│       │
│       ├── middleware/
│       │   └── user-scope.middleware.js
│       │
│       └── routes/
│           ├── user.routes.js
│           ├── profile.routes.js
│           ├── membership.routes.js
│           └── import.routes.js
│
└── shared/
    ├── database/
    ├── storage/
    ├── logging/
    └── utils/
```

---

# 5. Component Design

### 5.1 Main Components

| Component | Responsibility |
|---|---|
| User Controller | Receives and processes user-related API requests |
| User Service | Handles user creation, retrieval, and updates |
| Profile Service | Manages user profile information |
| Membership Service | Manages user-organization associations |
| User Status Service | Handles account activation and deactivation |
| User Repository | Executes user database operations |
| Membership Repository | Handles organization membership records |
| User Import Service | Processes bulk user imports |
| User Export Service | Generates authorized user exports |
| User Scope Middleware | Ensures users are accessed only within permitted scope |

### 5.2 Component Interaction

```mermaid
flowchart TD
    A[Frontend] --> B[User Controller]
    B --> C[Authentication and Authorization - M03]
    C --> D[User Service]

    D --> E[Profile Service]
    D --> F[Membership Service]
    D --> G[User Status Service]
    D --> H[User Repository]

    F --> I[Organization Repository / M02 Integration]
    G --> J[User History Repository]
    D --> K[Authentication Integration - M03]

    H --> L[(PostgreSQL)]
    I --> L
    J --> L

    D --> M[Audit Logging - M01]
```

### 5.3 User Service Responsibilities

The User Service coordinates the main user management operations.

Its responsibilities include:

- Validating new user data.
- Checking for duplicate accounts.
- Creating user records.
- Updating user information.
- Retrieving user information.
- Validating organization associations.
- Initiating authentication provisioning through M03.
- Coordinating account status changes.
- Recording user management events.

### 5.4 Integration with M03

M04 owns user account information, while M03 owns authentication credentials and access control.

The integration should support:

1. Creating an account record in M04.
2. Provisioning authentication credentials through M03.
3. Assigning roles through M03.
4. Updating account eligibility when user status changes.
5. Revoking access when an account is deactivated.
6. Coordinating account deletion and retention policies.

These operations should be coordinated so that a failure does not leave an account partially created or active without the required authentication state.

---

# 6. Database Design

M04 stores user account information, profile details, organization memberships, and user history.

### 6.1 Proposed Database Tables

| Table | Purpose |
|---|---|
| `users` | Stores primary user account information |
| `user_profiles` | Stores extended profile details |
| `user_organizations` | Maps users to organizations |
| `user_status_history` | Tracks account status changes |
| `user_import_jobs` | Tracks bulk import operations |
| `user_import_errors` | Stores individual import validation failures |

Authentication-specific records such as refresh tokens, sessions, roles, and permissions belong to M03.

### 6.2 Table: users

Stores the main user account information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique user ID |
| email | VARCHAR(255) | NOT NULL | User email |
| normalized_email | VARCHAR(255) | NOT NULL | Normalized email for duplicate checking |
| first_name | VARCHAR(100) | NOT NULL | First name |
| last_name | VARCHAR(100) | Nullable | Last name |
| phone | VARCHAR(30) | Nullable | Contact number |
| status | VARCHAR(30) | NOT NULL | Account status |
| email_verified_at | TIMESTAMP | Nullable | Email verification timestamp |
| phone_verified_at | TIMESTAMP | Nullable | Phone verification timestamp |
| created_by | UUID | Nullable | User who created the account |
| updated_by | UUID | Nullable | User who last updated the account |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |
| deleted_at | TIMESTAMP | Nullable | Soft deletion timestamp |

**Suggested status values:**

- Pending
- Active
- Inactive
- Suspended

The exact status lifecycle must be confirmed with the product requirements.

**Constraints:**

- `normalized_email` must be unique according to the approved account identity policy.
- Email should be normalized consistently before saving.
- Account deletion should follow retention and dependency policies.

### 6.3 Table: user_profiles

Stores extended profile information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique profile ID |
| user_id | UUID | FK, UNIQUE | Related user |
| profile_picture_url | TEXT | Nullable | Profile image |
| date_of_birth | DATE | Nullable | Date of birth, if required |
| gender | VARCHAR(50) | Nullable | Gender, if required |
| designation | VARCHAR(150) | Nullable | Job designation |
| department | VARCHAR(150) | Nullable | Department |
| bio | TEXT | Nullable | Profile description |
| address_line_1 | VARCHAR(255) | Nullable | Address |
| address_line_2 | VARCHAR(255) | Nullable | Additional address |
| city | VARCHAR(100) | Nullable | City |
| state | VARCHAR(100) | Nullable | State |
| country | VARCHAR(100) | Nullable | Country |
| postal_code | VARCHAR(20) | Nullable | Postal code |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

Only collect personal information required by the LMS. Sensitive or optional profile fields should be subject to appropriate access and retention rules.

### 6.4 Table: user_organizations

Maps users to organizations.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Membership ID |
| user_id | UUID | FK | User ID |
| organization_id | UUID | FK / M02 reference | Organization ID |
| membership_status | VARCHAR(30) | NOT NULL | Membership status |
| joined_at | TIMESTAMP | Nullable | Membership start time |
| left_at | TIMESTAMP | Nullable | Membership end time |
| invited_by | UUID | Nullable | User who invited the member |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

**Suggested membership statuses:**

- Invited
- Active
- Inactive
- Suspended
- Removed

A user may have multiple organization memberships only if the product's tenancy and identity requirements permit it.

Role assignment is handled by M03 and should be linked to the appropriate organization scope.

### 6.5 Table: user_status_history

Tracks changes to user account status.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | History record ID |
| user_id | UUID | FK | User ID |
| previous_status | VARCHAR(30) | Nullable | Previous status |
| new_status | VARCHAR(30) | NOT NULL | New status |
| reason | TEXT | Nullable | Reason for change |
| changed_by | UUID | Nullable | User who changed the status |
| created_at | TIMESTAMP | NOT NULL | Change timestamp |

### 6.6 Table: user_import_jobs

Tracks bulk user import operations.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Import job ID |
| organization_id | UUID | Nullable | Target organization |
| uploaded_by | UUID | NOT NULL | User who uploaded the file |
| file_name | VARCHAR(255) | NOT NULL | Uploaded file name |
| total_records | INTEGER | DEFAULT 0 | Total rows |
| successful_records | INTEGER | DEFAULT 0 | Successfully processed rows |
| failed_records | INTEGER | DEFAULT 0 | Failed rows |
| status | VARCHAR(30) | NOT NULL | Processing status |
| created_at | TIMESTAMP | NOT NULL | Upload timestamp |
| completed_at | TIMESTAMP | Nullable | Completion timestamp |

### 6.7 Table: user_import_errors

Stores validation and processing errors for individual imported records.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Error record ID |
| import_job_id | UUID | FK | Related import job |
| row_number | INTEGER | NOT NULL | Spreadsheet row number |
| field_name | VARCHAR(100) | Nullable | Field containing the error |
| error_code | VARCHAR(100) | NOT NULL | Validation error code |
| error_message | TEXT | NOT NULL | Error description |
| created_at | TIMESTAMP | NOT NULL | Error timestamp |

### 6.8 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| USER_PROFILES : has
    USERS ||--o{ USER_ORGANIZATIONS : belongs
    USERS ||--o{ USER_STATUS_HISTORY : tracks
    USERS ||--o{ USER_IMPORT_JOBS : uploads
    USER_IMPORT_JOBS ||--o{ USER_IMPORT_ERRORS : contains

    USERS {
        uuid id PK
        string email
        string normalized_email
        string first_name
        string last_name
        string status
    }

    USER_PROFILES {
        uuid id PK
        uuid user_id FK
        string profile_picture_url
        string designation
        string department
    }

    USER_ORGANIZATIONS {
        uuid id PK
        uuid user_id FK
        uuid organization_id
        string membership_status
    }

    USER_STATUS_HISTORY {
        uuid id PK
        uuid user_id FK
        string previous_status
        string new_status
        uuid changed_by
    }

    USER_IMPORT_JOBS {
        uuid id PK
        uuid organization_id
        uuid uploaded_by
        integer total_records
        string status
    }

    USER_IMPORT_ERRORS {
        uuid id PK
        uuid import_job_id FK
        integer row_number
        string error_code
    }
```

### 6.9 Database Relationships

| Relationship | Description |
|---|---|
| Users → User Profiles | One user has one extended profile |
| Users → User Organizations | One user can have one or more organization memberships |
| Users → User Status History | One user can have multiple status history records |
| Users → User Import Jobs | A user can upload multiple import jobs |
| User Import Jobs → User Import Errors | One import job can contain multiple row-level errors |

### 6.10 Indexes and Constraints

Recommended indexes:

- `users(normalized_email)` — unique according to identity policy.
- `users(status)`
- `users(created_at)`
- `user_profiles(user_id)` — unique.
- `user_organizations(user_id, organization_id)` — unique for the applicable membership lifecycle.
- `user_organizations(organization_id, membership_status)`
- `user_status_history(user_id, created_at)`
- `user_import_jobs(organization_id, status)`
- `user_import_errors(import_job_id, row_number)`

Use appropriate foreign keys for relationships within the database. Organization references should follow the agreed M02 database integration strategy.

---

# 7. API Design

All user management APIs should use HTTPS and require appropriate authentication and authorization through M03.

### 7.1 User APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/users` | Create a user |
| GET | `/api/v1/users` | List users |
| GET | `/api/v1/users/:userId` | Get user details |
| PATCH | `/api/v1/users/:userId` | Update user details |
| DELETE | `/api/v1/users/:userId` | Deactivate or archive a user according to policy |
| POST | `/api/v1/users/:userId/activate` | Activate user |
| POST | `/api/v1/users/:userId/deactivate` | Deactivate user |
| POST | `/api/v1/users/:userId/suspend` | Suspend user |
| GET | `/api/v1/users/:userId/history` | Get user status history |

### 7.2 Profile APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/users/me/profile` | Get current user's profile |
| PATCH | `/api/v1/users/me/profile` | Update current user's profile |
| POST | `/api/v1/users/me/profile-picture` | Upload profile picture |
| DELETE | `/api/v1/users/me/profile-picture` | Remove profile picture |

### 7.3 Organization Membership APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/users/:userId/organizations` | List user's organization memberships |
| POST | `/api/v1/users/:userId/organizations` | Add user to an organization |
| PATCH | `/api/v1/users/:userId/organizations/:organizationId` | Update membership |
| DELETE | `/api/v1/users/:userId/organizations/:organizationId` | Remove membership |

### 7.4 Bulk Import and Export APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/users/import` | Upload bulk user file |
| GET | `/api/v1/users/import/:jobId` | Get import job status |
| GET | `/api/v1/users/import/:jobId/errors` | Get import errors |
| GET | `/api/v1/users/export` | Export permitted user records |

Bulk import and export should be enabled only if required by the PRD.

### 7.5 Create User API — Request

```json
{
  "email": "instructor@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+919876543210",
  "organizationId": "organization-uuid",
  "designation": "Senior Instructor",
  "department": "Technology"
}
```

The backend must derive the actor's permissions and permitted organization scope from trusted authentication context. It must not trust a client-supplied `organizationId` without validating access.

### 7.6 Create User API — Successful Response

```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "user-uuid",
    "email": "instructor@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "status": "Pending",
    "organizationId": "organization-uuid",
    "createdAt": "2026-11-09T10:00:00Z"
  }
}
```

### 7.7 User Listing API — Query Parameters

Example:

```http
GET /api/v1/users?page=1&limit=20&search=john&status=Active
```

Supported filters may include:

- `page`
- `limit`
- `search`
- `status`
- `organizationId`
- `membershipStatus`
- `createdFrom`
- `createdTo`
- `sortBy`
- `sortOrder`

The backend must enforce organization scope regardless of the filters supplied by the client.

### 7.8 Standard API Response

```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

---

# 8. User Management Workflows

### 8.1 Create User Workflow

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Frontend
    participant API as User API
    participant Auth as M03
    participant Service as User Service
    participant DB as Database
    participant M02 as Organization Module
    participant M03 as Authentication Module

    Admin->>UI: Enter user details
    UI->>API: POST /users
    API->>Auth: Validate identity and permissions
    Auth-->>API: Authorized
    API->>Service: Create user
    Service->>M02: Validate organization
    M02-->>Service: Organization valid
    Service->>DB: Check duplicate email
    DB-->>Service: No duplicate
    Service->>DB: Create user and membership
    Service->>M03: Provision authentication account
    M03-->>Service: Provisioning result
    Service-->>API: User created
    API-->>UI: Success response
    UI-->>Admin: Display user details
```

**Implementation note:** User creation and authentication provisioning must be coordinated. Use a database transaction for local records and an idempotent integration workflow or outbox pattern for cross-module operations. If provisioning fails, the account should remain in a controlled pending state and be safely retryable.

### 8.2 Update User Workflow

1. Admin opens a user record.
2. Frontend requests user details.
3. Backend validates the admin's permissions.
4. Backend checks whether the user belongs to the permitted organization scope.
5. Admin updates permitted profile fields.
6. Backend validates the submitted data.
7. User Service updates the record.
8. Updated information is saved.
9. User history or audit event is recorded.
10. Updated user information is returned.

### 8.3 Deactivate User Workflow

```mermaid
flowchart TD
    A[Admin Selects User] --> B[Request Deactivation]
    B --> C[Validate Admin Permission]
    C --> D{Authorized?}
    D -->|No| E[Reject Request]
    D -->|Yes| F[Check User Dependencies]
    F --> G[Update User Status]
    G --> H[Update Organization Membership if Required]
    H --> I[Notify M03 to Revoke Access]
    I --> J[Record Status History]
    J --> K[Return Success]
```

Deactivation must not automatically delete historical course activity, enrollment, assessment, or progress records.

### 8.4 Bulk User Import Workflow

```mermaid
flowchart TD
    A[Admin Uploads CSV / XLSX] --> B[Validate File Type and Size]
    B --> C[Create Import Job]
    C --> D[Parse File]
    D --> E[Validate Rows]
    E --> F{Valid Row?}
    F -->|Yes| G[Check Duplicate User]
    G --> H{Duplicate?}
    H -->|No| I[Create User]
    H -->|Yes| J[Record Row Error]
    F -->|No| J
    I --> K[Update Success Count]
    J --> L[Update Failure Count]
    K --> M[Continue Next Row]
    L --> M
    M --> N{More Rows?}
    N -->|Yes| E
    N -->|No| O[Mark Import Completed]
    O --> P[Show Import Summary]
```

The import process should:

- Validate file format and size.
- Validate mandatory columns.
- Normalize email addresses.
- Detect duplicates.
- Process records in manageable batches.
- Record row-level errors.
- Avoid creating duplicate accounts during retries.
- Provide a final import summary.

---

# 9. Organization-Level User Management

### 9.1 Organization Isolation

The LMS supports multiple organizations.

User access must be restricted according to the user's organization memberships and permissions.

Example:

- Organization A has its own instructors and learners.
- Organization B has its own instructors and learners.
- Organization A's administrator must not access Organization B's users.

### 9.2 Organization-Level Access Rules

| Actor | Permitted Access |
|---|---|
| Platform Admin | Users across organizations, subject to platform permissions |
| Organization Admin | Users within permitted organization |
| Instructor | User information required for assigned teaching responsibilities |
| Learner | Own profile and explicitly permitted user information |

### 9.3 Tenant Isolation Rules

- Every organization-scoped query must use validated organization context.
- Do not rely solely on client-supplied organization IDs.
- Validate organization membership before performing user operations.
- Prevent cross-organization profile updates.
- Prevent cross-organization user exports.
- Apply the same isolation rules to bulk imports and background jobs.

### 9.4 Multiple Organization Membership

If a user belongs to multiple organizations:

- Maintain one primary user identity.
- Store each organization association separately.
- Maintain organization-scoped role assignments through M03.
- Resolve the active organization context for each request.
- Validate resource access against the selected organization.

This capability requires confirmation from the product requirements.

---

# 10. Business Rules

| ID | Business Rule |
|---|---|
| BR-01 | Every user must have a unique user ID |
| BR-02 | Email uniqueness must follow the approved identity policy |
| BR-03 | Required user fields must be validated before account creation |
| BR-04 | User profiles must be associated with valid user records |
| BR-05 | Organization memberships must reference valid organizations |
| BR-06 | Users may only be managed within the actor's authorized scope |
| BR-07 | Organization Admins cannot manage users from other organizations |
| BR-08 | User account status must follow defined lifecycle rules |
| BR-09 | Deactivated users must not be able to establish new authenticated sessions |
| BR-10 | Existing sessions must be revoked when access is disabled, through M03 |
| BR-11 | User deletion must respect dependent records and retention policies |
| BR-12 | Role assignment must be handled through M03 |
| BR-13 | Password management must be handled through M03 |
| BR-14 | Bulk import must validate each record before processing |
| BR-15 | Duplicate accounts must not be created through import retries |
| BR-16 | User status changes must be recorded in history |
| BR-17 | User profile updates must be restricted to permitted fields |
| BR-18 | Sensitive profile information must be accessible only to authorized users |
| BR-19 | User deactivation must not remove learning history |
| BR-20 | User information must be exposed to other modules through defined interfaces |

---

# 11. Validation and Error Handling

### 11.1 Validation Rules

| Field | Validation |
|---|---|
| Email | Required, valid format, normalized |
| First Name | Required, length limit |
| Last Name | Optional or required based on product policy |
| Phone | Valid format when supplied |
| Organization ID | Must reference a valid organization |
| Profile Picture | Allowed file type and size |
| User Status | Must be an allowed lifecycle value |
| Import File | Supported format, size, and column validation |

### 11.2 Standard Error Codes

| HTTP Status | Error Code | Description |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid input |
| 401 | `UNAUTHORIZED` | Authentication required |
| 403 | `FORBIDDEN` | Insufficient permissions |
| 404 | `USER_NOT_FOUND` | User does not exist or is not accessible |
| 404 | `ORGANIZATION_NOT_FOUND` | Organization does not exist |
| 409 | `EMAIL_ALREADY_EXISTS` | Email conflicts with an existing account |
| 409 | `USER_ALREADY_ACTIVE` | User is already active |
| 409 | `INVALID_USER_STATUS` | Invalid status transition |
| 409 | `MEMBERSHIP_ALREADY_EXISTS` | Existing organization membership |
| 413 | `FILE_TOO_LARGE` | Import or image file exceeds size limit |
| 415 | `UNSUPPORTED_FILE_TYPE` | Unsupported upload format |
| 422 | `IMPORT_VALIDATION_FAILED` | Import data contains invalid records |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server error |

### 11.3 Error Handling Principles

- Return consistent API error responses.
- Do not expose internal database details.
- Do not reveal another organization's user information.
- Log failures with appropriate request context.
- Avoid exposing sensitive personal information in logs.
- Return row-level errors for bulk imports.
- Ensure failed operations do not leave inconsistent user and membership records.

---

# 12. Testing Plan

### 12.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Create user with valid data | User is created |
| Create user with invalid email | Validation error |
| Create user with duplicate email | Conflict error |
| Update user details | Updated record returned |
| Retrieve user details | Correct user information returned |
| Deactivate active user | Status updated |
| Activate inactive user | Status updated |
| Create organization membership | Membership created |
| Duplicate membership creation | Conflict error |
| Validate import row | Correct validation result |
| Record status change | History entry created |

### 12.2 Integration Testing

| Test Case | Expected Result |
|---|---|
| Create user with valid organization | User and membership created |
| Create user with invalid organization | Request rejected |
| Create user and provision authentication | M04 and M03 remain consistent |
| Update user profile | Changes saved |
| Deactivate user | M03 access is revoked |
| List users as Organization Admin | Only permitted organization users returned |
| Access another organization's user | Request rejected |
| Bulk import valid records | Users created |
| Bulk import duplicate records | Duplicates rejected and recorded |
| Export users | Only permitted records exported |

### 12.3 Security Testing

- Cross-organization user access.
- Unauthorized profile updates.
- Unauthorized user creation.
- Privilege escalation through user input.
- Sensitive profile data exposure.
- Malicious file upload.
- Import file injection.
- Unauthorized user exports.
- IDOR (Insecure Direct Object Reference) attacks.
- Account status bypass.

### 12.4 Performance Testing

- Large user listing requests.
- Search across large user datasets.
- Concurrent user creation.
- Bulk import of large files.
- User export performance.
- Organization-level filtering performance.

---

# 13. Definition of Done

M04 is considered complete when:

- [ ] User creation is implemented.
- [ ] User listing and search are implemented.
- [ ] User details retrieval is implemented.
- [ ] User profile updates are implemented.
- [ ] User activation and deactivation are implemented.
- [ ] Organization membership management is implemented.
- [ ] Organization-level access isolation is enforced.
- [ ] M03 authentication integration is completed.
- [ ] User history is recorded.
- [ ] Bulk import is implemented if required.
- [ ] Bulk export is implemented if required.
- [ ] Profile picture handling is implemented if required.
- [ ] API validation is completed.
- [ ] Unit tests are completed.
- [ ] Integration tests are completed.
- [ ] Security tests are completed.
- [ ] API documentation is completed.
- [ ] Technical review is approved.

---

# 14. Pending Decisions

The following decisions must be confirmed against the PRD before implementation.

| ID | Decision | Options / Considerations | Status |
|---|---|---|---|
| PD-01 | User identity model | One global account or separate accounts per organization | Pending |
| PD-02 | Email uniqueness | Platform-wide or organization-scoped | Pending |
| PD-03 | Multiple organization memberships | Supported or single-organization membership | Pending |
| PD-04 | User creation | Admin-created, self-registration, or both | Pending |
| PD-05 | Account verification | Email, phone, or administrator approval | Pending |
| PD-06 | User profile fields | Minimum required and optional fields | Pending |
| PD-07 | User lifecycle | Pending, Active, Inactive, Suspended, Archived | Pending |
| PD-08 | Bulk import | CSV, XLSX, or both | Pending |
| PD-09 | Bulk export | CSV, XLSX, or both | Pending |
| PD-10 | Profile picture | Required, optional, or unsupported | Pending |
| PD-11 | User deletion | Soft delete, archive, or permanent deletion policy | Pending |
| PD-12 | Organization membership | Invitation and approval workflow | Pending |
| PD-13 | Authentication provisioning | Synchronous or background integration with M03 | Pending |
| PD-14 | Role assignment | M03-managed roles and permissions | Pending |
| PD-15 | User notifications | Email or other notification integration | Pending |
| PD-16 | User data retention | Retention and privacy requirements | Pending |

---

# 15. Review and Approval

### 15.1 Review Checklist

| Review Area | Responsible Role | Status |
|---|---|---|
| Requirements validation | Product / Project Team | Pending |
| User data model | Backend Developer | Pending |
| Database design | Backend Developer / Database Reviewer | Pending |
| Frontend user management | Frontend Developer | Pending |
| Authentication integration | Backend Developer | Pending |
| Organization isolation | Backend Developer / Security Reviewer | Pending |
| API validation | Backend Developer | Pending |
| Bulk import and export | Backend Developer / QA | Pending |
| Security testing | QA / Security Reviewer | Pending |
| Final technical approval | Tech Lead | Pending |

### 15.2 Approval

| Role | Name | Approval | Date |
|---|---|---|---|
| Project Reviewer |  | Pending |  |
| Backend Reviewer |  | Pending |  |
| Frontend Reviewer |  | Pending |  |
| QA Reviewer |  | Pending |  |
| Technical Lead |  | Pending |  |

---

# End of Document

**M04 — User Management LLD**

**Next Module:** M05 — Course Management
