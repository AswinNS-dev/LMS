# M07 — Enrollment Management
## Low-Level Design (LLD)

**Project:** TETRAVATE Learning Management System (LMS)  
**Module ID:** M07  
**Module Name:** Enrollment Management  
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
8. [Enrollment Workflows](#8-enrollment-workflows)
9. [Organization-Level Enrollment Management](#9-organization-level-enrollment-management)
10. [Business Rules](#10-business-rules)
11. [Validation and Error Handling](#11-validation-and-error-handling)
12. [Testing Plan](#12-testing-plan)
13. [Definition of Done](#13-definition-of-done)
14. [Pending Decisions](#14-pending-decisions)
15. [Review and Approval](#15-review-and-approval)

---

# 1. Overview

The Enrollment Management module manages the process through which learners are assigned or registered to courses within the TETRAVATE LMS.

It acts as the connection between learners and courses, ensuring that only eligible learners can access courses they have been enrolled in.

M07 coordinates with User Management (M04), Course Management (M05), Learning Content Management (M06), and Authentication & Authorization (M03).

### 1.1 Purpose

- Enroll learners into courses.
- Support administrator-managed enrollment.
- Support learner self-enrollment where permitted.
- Manage enrollment status.
- Allow administrators to view and manage enrollments.
- Prevent duplicate enrollments.
- Support enrollment approval where required.
- Manage enrollment cancellation and withdrawal.
- Track enrollment dates.
- Validate course availability and eligibility.
- Provide enrollment information to other LMS modules.

### 1.2 High-Level Concept

For example:

An Organization Admin creates a course through M05 and makes it available to learners.

The admin selects a group of learners and enrolls them into the course.

M07 validates the learners, checks course availability, creates enrollment records, and provides the necessary enrollment information to the LMS.

Once enrolled, learners can access the course content through the relevant modules, subject to course availability and access policies.

---

# 2. Objectives

The primary objectives of M07 are:

1. Provide a centralized enrollment management system.
2. Allow administrators to enroll learners into courses.
3. Support self-enrollment if enabled.
4. Validate learner eligibility.
5. Prevent duplicate enrollments.
6. Maintain enrollment status and history.
7. Support enrollment cancellation and withdrawal.
8. Support enrollment approval workflows if required.
9. Provide enrollment records to other modules.
10. Maintain organization-level data isolation.
11. Support bulk enrollment if required.
12. Maintain accurate enrollment statistics.

---

# 3. Module Scope and Responsibilities

### 3.1 Responsibilities

| Functionality | Description |
|---|---|
| Manual Enrollment | Admin enrolls learners into courses |
| Self-Enrollment | Learners enroll themselves where permitted |
| Bulk Enrollment | Enroll multiple learners into a course |
| Enrollment Listing | Display enrollment records |
| Enrollment Details | Retrieve individual enrollment information |
| Enrollment Status | Manage enrollment lifecycle |
| Enrollment Approval | Approve or reject enrollment requests |
| Enrollment Cancellation | Cancel an enrollment |
| Learner Withdrawal | Allow learners to withdraw where permitted |
| Eligibility Validation | Check whether learners can enroll |
| Duplicate Prevention | Prevent duplicate active enrollments |
| Enrollment History | Track enrollment changes |
| Enrollment Statistics | Provide enrollment counts and summaries |

### 3.2 Enrollment Types

| Type | Description |
|---|---|
| Admin Enrollment | Organization Admin or authorized staff enrolls a learner |
| Self-Enrollment | Learner enrolls through the LMS |
| Bulk Enrollment | Multiple learners are enrolled together |
| Invitation-Based Enrollment | Learner receives an enrollment invitation |
| Automatic Enrollment | Enrollment triggered by an approved LMS workflow |

These enrollment types should be enabled according to the product requirements.

### 3.3 Module Ownership

| Module | Responsibility |
|---|---|
| M02 — Organization / Tenant Management | Organization and tenant information |
| M03 — Authentication & Authorization | Identity, authentication, and access control |
| M04 — User Management | User accounts and profiles |
| M05 — Course Management | Course information and availability |
| M06 — Learning Content Management | Course learning materials |
| M07 — Enrollment Management | Learner-course enrollment records |
| M08 — Learning Progress Management | Learner progress tracking |
| M09 — Assessment Management | Assessments and learner submissions |

### 3.4 Out of Scope

The following are not owned by M07:

- User account creation.
- Course creation and editing.
- Learning content creation.
- Course progress tracking.
- Assessment creation.
- Assessment grading.
- Payment processing, unless separately introduced.
- Certificate generation.

M07 only manages the enrollment relationship and its lifecycle.

---

# 4. Technical Architecture

### 4.1 Proposed Technology Stack

| Layer | Proposed Technology | Purpose |
|---|---|---|
| Frontend | React.js | Enrollment management interface |
| Backend | Node.js with Express.js | Enrollment APIs |
| Database | PostgreSQL | Enrollment records |
| Authentication | M03 | User identity verification |
| Authorization | M03 | Permission validation |
| Validation | Zod / Joi | Request validation |
| Background Jobs | Job Queue | Bulk enrollment processing |
| Notifications | Notification Service | Enrollment confirmation |
| Logging | Application Logger | Enrollment activity tracking |

The proposed technologies should be aligned with the final project technology decisions.

### 4.2 Architecture Diagram

```mermaid
flowchart TD
    A[Admin / Learner] --> B[Frontend - React]
    B --> C[Enrollment API]
    C --> D[Authentication Middleware - M03]
    D --> E[Authorization Middleware - M03]
    E --> F[Enrollment Controller]
    F --> G[Enrollment Service]

    G --> H[User Management - M04]
    G --> I[Course Management - M05]
    G --> J[Enrollment Repository]
    G --> K[Notification Service]

    J --> L[(PostgreSQL)]
    K --> M[Email / In-App Notifications]

    G --> N[Learning Progress - M08]
    G --> O[Audit Logging]
```

### 4.3 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── enrollment-management/
│       │
│       ├── controllers/
│       │   ├── enrollment.controller.js
│       │   ├── enrollment-request.controller.js
│       │   └── enrollment-import.controller.js
│       │
│       ├── services/
│       │   ├── enrollment.service.js
│       │   ├── enrollment-validation.service.js
│       │   ├── enrollment-status.service.js
│       │   ├── enrollment-request.service.js
│       │   └── enrollment-import.service.js
│       │
│       ├── repositories/
│       │   ├── enrollment.repository.js
│       │   ├── enrollment-history.repository.js
│       │   ├── enrollment-request.repository.js
│       │   └── enrollment-import.repository.js
│       │
│       ├── validators/
│       │   ├── enrollment-create.validator.js
│       │   ├── enrollment-update.validator.js
│       │   └── enrollment-import.validator.js
│       │
│       └── routes/
│           ├── enrollment.routes.js
│           ├── enrollment-request.routes.js
│           └── enrollment-import.routes.js
│
└── shared/
    ├── database/
    ├── logging/
    ├── notifications/
    └── utils/
```

---

# 5. Component Design

### 5.1 Main Components

| Component | Responsibility |
|---|---|
| Enrollment Controller | Receives enrollment API requests |
| Enrollment Service | Coordinates enrollment operations |
| Enrollment Validation Service | Validates learner and course eligibility |
| Enrollment Status Service | Manages enrollment status transitions |
| Enrollment Request Service | Handles approval-based enrollment requests |
| Enrollment Import Service | Handles bulk enrollment |
| Enrollment Repository | Performs database operations |
| Enrollment History Repository | Stores enrollment history |
| Notification Service | Sends enrollment notifications |
| Enrollment API Middleware | Enforces authenticated access and permissions |

### 5.2 Component Interaction

```mermaid
flowchart TD
    A[Frontend] --> B[Enrollment Controller]
    B --> C[Authentication and Authorization - M03]
    C --> D[Enrollment Service]

    D --> E[Enrollment Validation Service]
    D --> F[Enrollment Status Service]
    D --> G[Enrollment Request Service]
    D --> H[Enrollment Repository]

    E --> I[User Management - M04]
    E --> J[Course Management - M05]

    F --> K[Enrollment History Repository]
    G --> L[Enrollment Request Repository]

    H --> M[(PostgreSQL)]
    K --> M
    L --> M

    D --> N[Notification Service]
    D --> O[Learning Progress - M08]
```

### 5.3 Enrollment Service Responsibilities

The Enrollment Service is responsible for:

- Creating enrollment records.
- Validating learner eligibility.
- Validating course availability.
- Checking existing enrollment records.
- Managing enrollment status.
- Processing enrollment cancellation.
- Processing learner withdrawal.
- Coordinating bulk enrollment.
- Maintaining enrollment history.
- Triggering enrollment-related notifications.

### 5.4 Integration with Other Modules

| Module | Integration Purpose |
|---|---|
| M03 | Authenticate users and validate permissions |
| M04 | Retrieve learner information and account status |
| M05 | Verify course existence, status, and enrollment settings |
| M06 | Ensure published learning content is available to eligible learners |
| M08 | Provide enrollment information for progress initialization |
| M09 | Provide enrollment eligibility information for assessment access |

M07 should not directly manage the internal functionality of these modules.

---

# 6. Database Design

M07 maintains enrollment records and related enrollment lifecycle information.

### 6.1 Proposed Database Tables

| Table | Purpose |
|---|---|
| `enrollments` | Main learner-course enrollment records |
| `enrollment_history` | Tracks enrollment status changes |
| `enrollment_requests` | Stores approval-based enrollment requests |
| `enrollment_import_jobs` | Tracks bulk enrollment operations |
| `enrollment_import_errors` | Stores individual bulk import failures |

### 6.2 Table: enrollments

Stores the relationship between learners and courses.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique enrollment ID |
| user_id | UUID | NOT NULL | Learner ID from M04 |
| course_id | UUID | NOT NULL | Course ID from M05 |
| organization_id | UUID | NOT NULL | Organization ID |
| enrollment_type | VARCHAR(30) | NOT NULL | Admin, self, bulk, invitation |
| status | VARCHAR(30) | NOT NULL | Enrollment status |
| enrolled_at | TIMESTAMP | NOT NULL | Enrollment timestamp |
| approved_by | UUID | Nullable | Approving administrator |
| approved_at | TIMESTAMP | Nullable | Approval timestamp |
| start_date | TIMESTAMP | Nullable | Enrollment start date |
| end_date | TIMESTAMP | Nullable | Enrollment end date |
| cancelled_at | TIMESTAMP | Nullable | Cancellation timestamp |
| withdrawn_at | TIMESTAMP | Nullable | Withdrawal timestamp |
| created_by | UUID | Nullable | Actor who initiated enrollment |
| created_at | TIMESTAMP | NOT NULL | Record creation |
| updated_at | TIMESTAMP | NOT NULL | Last modification |

**Suggested enrollment statuses:**

- Pending
- Active
- Completed
- Cancelled
- Withdrawn
- Expired
- Rejected

The final lifecycle should be confirmed against the PRD.

### 6.3 Table: enrollment_history

Stores changes made to enrollment records.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | History record ID |
| enrollment_id | UUID | FK | Enrollment ID |
| previous_status | VARCHAR(30) | Nullable | Previous status |
| new_status | VARCHAR(30) | NOT NULL | Updated status |
| reason | TEXT | Nullable | Reason for change |
| changed_by | UUID | Nullable | Actor who performed the change |
| created_at | TIMESTAMP | NOT NULL | Change timestamp |

### 6.4 Table: enrollment_requests

Stores requests submitted by learners when course enrollment requires approval.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Request ID |
| user_id | UUID | NOT NULL | Learner ID |
| course_id | UUID | NOT NULL | Course ID |
| organization_id | UUID | NOT NULL | Organization ID |
| status | VARCHAR(30) | NOT NULL | Pending, Approved, Rejected |
| requested_at | TIMESTAMP | NOT NULL | Request timestamp |
| reviewed_by | UUID | Nullable | Reviewer ID |
| reviewed_at | TIMESTAMP | Nullable | Review timestamp |
| rejection_reason | TEXT | Nullable | Reason for rejection |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Modification timestamp |

### 6.5 Table: enrollment_import_jobs

Tracks bulk enrollment operations.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Import job ID |
| course_id | UUID | NOT NULL | Target course |
| organization_id | UUID | NOT NULL | Organization ID |
| uploaded_by | UUID | NOT NULL | Admin who uploaded the file |
| file_name | VARCHAR(255) | NOT NULL | Uploaded file name |
| total_records | INTEGER | DEFAULT 0 | Total records |
| successful_records | INTEGER | DEFAULT 0 | Successful enrollments |
| failed_records | INTEGER | DEFAULT 0 | Failed enrollments |
| status | VARCHAR(30) | NOT NULL | Processing status |
| created_at | TIMESTAMP | NOT NULL | Upload timestamp |
| completed_at | TIMESTAMP | Nullable | Completion timestamp |

### 6.6 Table: enrollment_import_errors

Stores individual import errors.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Error ID |
| import_job_id | UUID | FK | Related import job |
| row_number | INTEGER | NOT NULL | Spreadsheet row |
| user_id | UUID | Nullable | Associated user if identified |
| error_code | VARCHAR(100) | NOT NULL | Error code |
| error_message | TEXT | NOT NULL | Error description |
| created_at | TIMESTAMP | NOT NULL | Error timestamp |

### 6.7 Entity Relationship Diagram

```mermaid
erDiagram
    ENROLLMENTS ||--o{ ENROLLMENT_HISTORY : tracks

    ENROLLMENTS {
        uuid id PK
        uuid user_id
        uuid course_id
        uuid organization_id
        string enrollment_type
        string status
        timestamp enrolled_at
        timestamp start_date
        timestamp end_date
    }

    ENROLLMENT_HISTORY {
        uuid id PK
        uuid enrollment_id FK
        string previous_status
        string new_status
        uuid changed_by
        timestamp created_at
    }

    ENROLLMENT_REQUESTS {
        uuid id PK
        uuid user_id
        uuid course_id
        uuid organization_id
        string status
        uuid reviewed_by
        timestamp requested_at
    }

    ENROLLMENT_IMPORT_JOBS ||--o{ ENROLLMENT_IMPORT_ERRORS : contains

    ENROLLMENT_IMPORT_JOBS {
        uuid id PK
        uuid course_id
        uuid organization_id
        uuid uploaded_by
        integer total_records
        string status
    }

    ENROLLMENT_IMPORT_ERRORS {
        uuid id PK
        uuid import_job_id FK
        integer row_number
        string error_code
    }
```

### 6.8 External Relationships

The following relationships exist logically across modules:

| M07 Table | External Module | Reference |
|---|---|---|
| enrollments.user_id | M04 | User ID |
| enrollments.course_id | M05 | Course ID |
| enrollments.organization_id | M02 | Organization ID |
| enrollment_requests.user_id | M04 | User ID |
| enrollment_requests.course_id | M05 | Course ID |

These are cross-module references. Whether database-level foreign keys are appropriate depends on the final database ownership and deployment architecture.

### 6.9 Indexes and Constraints

Recommended indexes:

- `enrollments(user_id)`
- `enrollments(course_id)`
- `enrollments(organization_id)`
- `enrollments(status)`
- `enrollments(course_id, status)`
- `enrollments(user_id, course_id)`
- `enrollment_history(enrollment_id, created_at)`
- `enrollment_requests(course_id, status)`
- `enrollment_requests(user_id, course_id)`
- `enrollment_import_jobs(organization_id, status)`

A unique constraint or partial unique index should prevent multiple active or pending enrollments for the same learner-course pair, according to the agreed re-enrollment policy.

---

# 7. API Design

All APIs must use HTTPS and require appropriate authentication and authorization through M03.

### 7.1 Enrollment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/enrollments` | Create an enrollment |
| GET | `/api/v1/enrollments` | List enrollments |
| GET | `/api/v1/enrollments/:enrollmentId` | Get enrollment details |
| PATCH | `/api/v1/enrollments/:enrollmentId` | Update permitted enrollment fields |
| POST | `/api/v1/enrollments/:enrollmentId/cancel` | Cancel enrollment |
| POST | `/api/v1/enrollments/:enrollmentId/withdraw` | Withdraw from course |
| GET | `/api/v1/enrollments/:enrollmentId/history` | Get enrollment history |

### 7.2 Learner APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/my-enrollments` | List current learner's enrollments |
| POST | `/api/v1/courses/:courseId/enroll` | Self-enroll in a course |
| POST | `/api/v1/courses/:courseId/enrollment-request` | Request enrollment |
| GET | `/api/v1/my-enrollment-requests` | View own enrollment requests |

### 7.3 Enrollment Approval APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/enrollment-requests` | List pending requests |
| POST | `/api/v1/enrollment-requests/:requestId/approve` | Approve a request |
| POST | `/api/v1/enrollment-requests/:requestId/reject` | Reject a request |

### 7.4 Bulk Enrollment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/enrollments/bulk` | Upload bulk enrollment file |
| GET | `/api/v1/enrollments/bulk/:jobId` | Get bulk job status |
| GET | `/api/v1/enrollments/bulk/:jobId/errors` | Get row-level errors |

### 7.5 Create Enrollment API — Request

```json
{
  "userId": "user-uuid",
  "courseId": "course-uuid",
  "organizationId": "organization-uuid",
  "enrollmentType": "admin"
}
```

The backend must validate that the actor can enroll the specified learner into the specified course and organization. Client-supplied IDs must never be treated as proof of authorization.

### 7.6 Create Enrollment API — Successful Response

```json
{
  "success": true,
  "message": "Learner enrolled successfully",
  "data": {
    "id": "enrollment-uuid",
    "userId": "user-uuid",
    "courseId": "course-uuid",
    "organizationId": "organization-uuid",
    "enrollmentType": "admin",
    "status": "Active",
    "enrolledAt": "2026-11-09T06:30:00Z"
  }
}
```

### 7.7 List Enrollments API

Example:

```http
GET /api/v1/enrollments?courseId=course-uuid&status=Active&page=1&limit=20
```

Supported filters:

- `courseId`
- `userId`
- `organizationId`
- `status`
- `enrollmentType`
- `page`
- `limit`
- `sortBy`
- `sortOrder`

The backend must apply the actor's authorized organization scope independently of the requested filters.

### 7.8 Standard API Response

```json
{
  "success": true,
  "message": "Enrollments retrieved successfully",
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

# 8. Enrollment Workflows

### 8.1 Admin Enrollment Workflow

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Frontend
    participant API as Enrollment API
    participant Auth as M03
    participant Service as Enrollment Service
    participant User as M04
    participant Course as M05
    participant DB as Database

    Admin->>UI: Select learner and course
    UI->>API: POST /enrollments
    API->>Auth: Validate permission
    Auth-->>API: Authorized
    API->>Service: Create enrollment
    Service->>User: Validate learner
    User-->>Service: Learner valid
    Service->>Course: Validate course
    Course-->>Service: Course available
    Service->>DB: Check duplicate enrollment
    DB-->>Service: No duplicate
    Service->>DB: Create enrollment
    DB-->>Service: Enrollment saved
    Service-->>API: Enrollment created
    API-->>UI: Success response
    UI-->>Admin: Enrollment confirmation
```

### 8.2 Self-Enrollment Workflow

1. Learner logs into the LMS.
2. Learner views available courses.
3. Learner selects a course.
4. Frontend sends an enrollment request.
5. M03 validates the learner's identity.
6. M07 validates course eligibility and availability through M05.
7. M07 checks for an existing enrollment.
8. If self-enrollment is allowed, M07 creates the enrollment.
9. If approval is required, M07 creates a pending enrollment request instead.
10. The learner receives the appropriate response.

### 8.3 Enrollment Approval Workflow

```mermaid
flowchart TD
    A[Learner Requests Enrollment] --> B[Validate Request]
    B --> C{Approval Required?}
    C -->|No| D[Create Active Enrollment]
    C -->|Yes| E[Create Pending Request]
    E --> F[Notify Administrator]
    F --> G[Administrator Reviews]
    G --> H{Approved?}
    H -->|Yes| I[Create Active Enrollment]
    H -->|No| J[Mark Request Rejected]
    I --> K[Notify Learner]
    J --> K
```

### 8.4 Enrollment Cancellation Workflow

1. Authorized admin selects an enrollment.
2. Backend verifies the admin's permission.
3. M07 checks the current enrollment status.
4. M07 validates whether cancellation is allowed.
5. Enrollment status changes to Cancelled.
6. Cancellation details are recorded in enrollment history.
7. Relevant notifications are triggered.
8. M08 is informed if downstream progress handling is required.

### 8.5 Bulk Enrollment Workflow

```mermaid
flowchart TD
    A[Admin Uploads Learner List] --> B[Validate File]
    B --> C[Create Import Job]
    C --> D[Read Learner Records]
    D --> E[Validate Learner]
    E --> F[Validate Course Eligibility]
    F --> G{Valid?}
    G -->|Yes| H[Check Duplicate Enrollment]
    G -->|No| I[Record Error]
    H --> J{Already Enrolled?}
    J -->|Yes| I
    J -->|No| K[Create Enrollment]
    K --> L[Increment Success Count]
    I --> M[Increment Failure Count]
    L --> N[Next Record]
    M --> N
    N --> O{More Records?}
    O -->|Yes| D
    O -->|No| P[Complete Import Job]
    P --> Q[Display Import Summary]
```

---

# 9. Organization-Level Enrollment Management

### 9.1 Organization Isolation

TETRAVATE LMS supports multiple organizations.

Enrollment records must be restricted to the appropriate organization.

Example:

- Organization A manages its own courses and learner enrollments.
- Organization B manages its own courses and learner enrollments.
- Organization A must not access Organization B's enrollment records.

### 9.2 Access Rules

| Actor | Permitted Access |
|---|---|
| Platform Admin | Platform-wide enrollment access according to permissions |
| Organization Admin | Enrollment management within permitted organization |
| Instructor | Enrollment information for assigned courses where permitted |
| Learner | Own enrollment records |
| Other Staff | Access based on assigned permissions |

### 9.3 Tenant Isolation Rules

- Validate organization scope for every enrollment operation.
- Verify that the learner belongs to the permitted organization.
- Verify that the course belongs to the appropriate organization.
- Prevent cross-organization enrollment.
- Restrict bulk enrollment to authorized organization administrators.
- Apply organization-level filters to all enrollment listings and exports.
- Ensure background jobs preserve their original authorized organization context.

### 9.4 Course Eligibility

Before creating an enrollment, M07 must verify:

1. The learner exists.
2. The learner account is eligible for enrollment.
3. The course exists.
4. The course belongs to the expected organization.
5. The course is available for enrollment.
6. The enrollment window is open, if applicable.
7. The learner meets any defined eligibility requirements.
8. The learner is not already enrolled under a conflicting active enrollment.

---

# 10. Business Rules

| ID | Business Rule |
|---|---|
| BR-01 | Every enrollment must have a unique enrollment ID |
| BR-02 | Every enrollment must reference a valid learner |
| BR-03 | Every enrollment must reference a valid course |
| BR-04 | Every enrollment must belong to the correct organization |
| BR-05 | Duplicate active enrollments must be prevented |
| BR-06 | Only authorized actors can create enrollments |
| BR-07 | Self-enrollment must follow course enrollment settings |
| BR-08 | Approval-required courses must use an enrollment request workflow |
| BR-09 | Enrollment must be rejected when the course is unavailable |
| BR-10 | Enrollment must follow the configured enrollment window |
| BR-11 | Enrollment status must follow defined lifecycle transitions |
| BR-12 | Only authorized actors can cancel enrollments |
| BR-13 | Learner withdrawal must follow configured withdrawal rules |
| BR-14 | Enrollment status changes must be recorded in history |
| BR-15 | Bulk enrollment must validate every learner record |
| BR-16 | Bulk enrollment retries must not create duplicate records |
| BR-17 | Learners must only access courses for which they have valid enrollment or another explicitly permitted access grant |
| BR-18 | Organization-level enrollment isolation must be enforced |
| BR-19 | Enrollment cancellation must not automatically delete historical learning data |
| BR-20 | Completed enrollment records must be retained according to data retention policies |
| BR-21 | Enrollment creation and downstream notifications must be safely retryable |
| BR-22 | Enrollment approval must be performed by an authorized reviewer |

---

# 11. Validation and Error Handling

### 11.1 Validation Rules

| Field | Validation |
|---|---|
| User ID | Must reference a valid learner |
| Course ID | Must reference an existing course |
| Organization ID | Must reference the correct organization |
| Enrollment Type | Must be an allowed enrollment type |
| Enrollment Status | Must be a valid status transition |
| Start Date | Must follow course availability rules |
| End Date | Must follow configured date rules |
| Import File | Must use a supported format |
| Approval Request | Must be in a reviewable state |

### 11.2 Standard Error Codes

| HTTP Status | Error Code | Description |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid input |
| 401 | `UNAUTHORIZED` | Authentication required |
| 403 | `FORBIDDEN` | Insufficient permission |
| 404 | `USER_NOT_FOUND` | Learner not found or inaccessible |
| 404 | `COURSE_NOT_FOUND` | Course not found or inaccessible |
| 409 | `ALREADY_ENROLLED` | Existing active enrollment |
| 409 | `COURSE_NOT_AVAILABLE` | Course unavailable |
| 409 | `ENROLLMENT_WINDOW_CLOSED` | Enrollment period ended |
| 409 | `ENROLLMENT_REQUEST_EXISTS` | Existing pending request |
| 409 | `INVALID_ENROLLMENT_STATUS` | Invalid status transition |
| 409 | `APPROVAL_ALREADY_PROCESSED` | Request already reviewed |
| 413 | `FILE_TOO_LARGE` | Import file exceeds allowed size |
| 415 | `UNSUPPORTED_FILE_TYPE` | Unsupported file format |
| 422 | `ENROLLMENT_VALIDATION_FAILED` | Eligibility validation failed |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server error |

### 11.3 Error Handling Principles

- Use consistent API error responses.
- Prevent duplicate enrollment creation under concurrent requests.
- Use database transactions for enrollment creation and history updates.
- Avoid exposing unauthorized learner or course information.
- Record failed bulk enrollment rows.
- Ensure retry operations are idempotent.
- Preserve enrollment history when status changes.

---

# 12. Testing Plan

### 12.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Enroll valid learner | Enrollment created |
| Enroll invalid learner | Validation error |
| Enroll in invalid course | Course error |
| Enroll in unavailable course | Enrollment rejected |
| Duplicate enrollment | Conflict error |
| Self-enrollment enabled | Enrollment succeeds |
| Self-enrollment disabled | Enrollment rejected |
| Approval required | Pending request created |
| Approve valid request | Enrollment activated |
| Reject valid request | Request rejected |
| Cancel active enrollment | Status updated |
| Withdraw eligible learner | Withdrawal recorded |
| Invalid status transition | Request rejected |
| Bulk enrollment | Valid records processed |
| Duplicate bulk record | Duplicate prevented |

### 12.2 Integration Testing

| Test Case | Expected Result |
|---|---|
| Enrollment with M04 | Learner validated |
| Enrollment with M05 | Course eligibility validated |
| Enrollment with M03 | Permissions validated |
| Enrollment with M08 | Enrollment information shared |
| Enrollment cancellation with M08 | Downstream access/progress policy applied |
| Enrollment listing | Correct records returned |
| Organization isolation | Unauthorized records inaccessible |
| Enrollment notification | Correct notification triggered |
| Bulk enrollment | Import results recorded correctly |

### 12.3 Security Testing

- Unauthorized enrollment creation.
- Cross-organization enrollment.
- Enrollment using another learner's ID.
- Access to another learner's enrollment.
- Unauthorized enrollment cancellation.
- Unauthorized approval or rejection.
- Concurrent duplicate enrollment attempts.
- Manipulation of organization IDs.
- Bulk import authorization bypass.
- Direct API access without appropriate permissions.

### 12.4 Performance Testing

- Large enrollment listing requests.
- Concurrent learner enrollment.
- Bulk enrollment of large learner groups.
- Enrollment search and filtering.
- Enrollment statistics retrieval.
- Concurrent approval requests.

---

# 13. Definition of Done

M07 is considered complete when:

- [ ] Admin enrollment is implemented.
- [ ] Learner self-enrollment is implemented if required.
- [ ] Enrollment requests and approval are implemented if required.
- [ ] Enrollment listing and filtering are implemented.
- [ ] Enrollment details retrieval is implemented.
- [ ] Enrollment cancellation is implemented.
- [ ] Learner withdrawal is implemented if required.
- [ ] Enrollment status management is implemented.
- [ ] Enrollment history is maintained.
- [ ] Organization-level isolation is enforced.
- [ ] M03 integration is completed.
- [ ] M04 integration is completed.
- [ ] M05 integration is completed.
- [ ] M08 integration is completed where required.
- [ ] Bulk enrollment is implemented if required.
- [ ] Notifications are integrated if required.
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
| PD-01 | Enrollment methods | Admin, self-enrollment, invitation, automatic | Pending |
| PD-02 | Approval workflow | Required or optional | Pending |
| PD-03 | Re-enrollment | Allow learners to enroll again after completion or cancellation | Pending |
| PD-04 | Enrollment capacity | Unlimited or course-specific seat limits | Pending |
| PD-05 | Enrollment window | Open enrollment or configurable start/end dates | Pending |
| PD-06 | Course eligibility | Open to all or restricted by rules | Pending |
| PD-07 | Withdrawal policy | Allow or restrict learner withdrawal | Pending |
| PD-08 | Bulk enrollment | CSV, XLSX, or both | Pending |
| PD-09 | Enrollment invitations | Required or unsupported | Pending |
| PD-10 | Enrollment notifications | Email, in-app, or both | Pending |
| PD-11 | Enrollment expiry | Automatic expiration or manual management | Pending |
| PD-12 | Organization membership | Can learners enroll only in their own organization? | Pending |
| PD-13 | Progress initialization | Integration with M08 | Pending |
| PD-14 | Course cancellation | How existing enrollments are handled when a course is archived or cancelled | Pending |
| PD-15 | Enrollment access | When course content becomes accessible after enrollment | Pending |
| PD-16 | Payment integration | Whether paid course enrollment is supported | Pending |
| PD-17 | Seat reservation | Whether pending requests reserve course capacity | Pending |

---

# 15. Review and Approval

### 15.1 Review Checklist

| Review Area | Responsible Role | Status |
|---|---|---|
| Requirements validation | Product / Project Team | Pending |
| Enrollment business rules | Backend Developer | Pending |
| Database design | Backend Developer / Database Reviewer | Pending |
| API design | Backend Developer | Pending |
| Frontend enrollment interface | Frontend Developer | Pending |
| M03 integration | Backend Developer | Pending |
| M04 integration | Backend Developer | Pending |
| M05 integration | Backend Developer | Pending |
| M08 integration | Backend Developer | Pending |
| Organization isolation | Security Reviewer | Pending |
| Functional testing | QA | Pending |
| Security testing | QA / Security Reviewer | Pending |
| Final technical approval | Tech Lead | Pending |

### 15.2 Approval

| Role | Name | Approval | Date |
|---|---|---|---|
| Project Reviewer | | Pending | |
| Backend Reviewer | | Pending | |
| Frontend Reviewer | | Pending | |
| QA Reviewer | | Pending | |
| Technical Lead | | Pending | |

---

# End of Document

**M07 — Enrollment Management LLD**

**Next Module:** M08 — Learning Progress Management
