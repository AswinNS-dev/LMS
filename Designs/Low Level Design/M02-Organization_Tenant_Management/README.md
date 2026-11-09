# TETRAVATE LMS – M02 Organization / Tenant Management
## Low-Level Design (LLD)

| Document Detail | Value |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M02 |
| Module Name | Organization / Tenant Management |
| Document Type | Low-Level Design |
| Version | 1.0 |
| Status | Draft – Pending Team Approval |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Architecture | Layered Modular Architecture |

---

# Table of Contents

| No. | Section | Description |
|---|---|---|
| 1 | [Module Overview](#1-module-overview) | Purpose, scope and dependencies |
| 2 | [Module Responsibilities](#2-module-responsibilities) | Included and excluded responsibilities |
| 3 | [Technical Architecture](#3-technical-architecture) | Backend architecture and folder structure |
| 4 | [Component Diagram](#4-component-diagram) | Internal component interactions |
| 5 | [Database Design](#5-database-design) | Tables, columns and relationships |
| 6 | [API Design](#6-api-design) | Endpoints and request/response structures |
| 7 | [Main Workflows](#7-main-workflows) | Organization and tenant management workflows |
| 8 | [Business Rules](#8-business-rules) | Organization-level rules and restrictions |
| 9 | [Error Handling](#9-error-handling) | Error codes and HTTP responses |
| 10 | [Testing Plan](#10-testing-plan) | Functional and integration test cases |
| 11 | [Definition of Done](#11-definition-of-done) | Completion criteria |
| 12 | [Pending Decisions](#12-pending-decisions) | Items requiring team confirmation |
| 13 | [Document Review and Approval](#document-review-and-approval) | Review and approval status |

---

# 1. Module Overview

## 1.1 Purpose

The Organization / Tenant Management module manages organizations registered on the TETRAVATE LMS platform.

It provides the functionality required to create, configure, update, activate, deactivate and manage individual organizations within the LMS.

The module follows a multi-tenant architecture, allowing multiple organizations to use the same LMS platform while maintaining separation of their data and configurations.

Each organization operates within its own logical tenant environment.

For example:

- Organization A manages its own instructors, learners and courses.
- Organization B manages its own instructors, learners and courses.
- Both organizations use the same LMS platform.
- Data belonging to one organization must not be accessible to another organization without explicitly authorized access.

M02 acts as the foundation for organization-level data ownership and tenant identification throughout the LMS.

## 1.2 Technical Overview

| Area | Proposed Decision |
|---|---|
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Architecture | Layered Modular Architecture |
| Multi-Tenancy Model | Shared Database with Logical Tenant Isolation |
| Organization Identification | UUID |
| Organization Configuration | Organization-specific settings |
| Tenant Lifecycle | Active, Inactive, Suspended |
| API Architecture | REST API |
| Security | Tenant-Level Access Control |
| Data Isolation | Organization ID-based isolation |

## 1.3 Primary Users

**Platform Administrator**

- Creates and manages organizations.
- Activates or deactivates organizations.
- Views organization information.
- Manages organization-level configurations.
- Handles organization lifecycle operations.

**Organization Administrator**

- Views their organization's information.
- Updates permitted organization profile information.
- Manages organization-specific configurations according to permissions.
- Accesses only their assigned organization's data.

Note: Organization Administrator permissions must be enforced through M03 and M04.

## 1.4 Module Dependencies

| Module ID | Module Name | Dependency |
|---|---|---|
| M01 | Platform / System Administration | Platform-level administrative control |
| M03 | Authentication & Authorization | Authentication and permission verification |
| M04 | User Management | User identity and organization membership |
| M05 | Course Management | Organization ownership of courses |
| M06 | Learning Content Management | Organization ownership of learning content |
| M07 | Enrollment Management | Organization-specific learner enrollment |
| M08 | Learning Progress Management | Organization-specific learning progress |

## 1.5 Multi-Tenant Architecture

The LMS uses a shared application and shared database architecture.

Each organization is identified by a unique `organization_id`.

Organization-owned records across the LMS must contain an organization identifier to enforce tenant isolation.

Example:

| Organization | Organization ID | Data Access |
|---|---|---|
| Organization A | UUID-A | Only Organization A's permitted data |
| Organization B | UUID-B | Only Organization B's permitted data |
| Organization C | UUID-C | Only Organization C's permitted data |

The application must validate the organization context before accessing or modifying tenant-owned resources.

---

# 2. Module Responsibilities

## 2.1 Included Responsibilities

- Create new organizations.
- Retrieve organization details.
- Update organization profiles.
- Manage organization status.
- Activate organizations.
- Deactivate organizations.
- Suspend organizations.
- Reactivate suspended organizations.
- Manage organization-level settings.
- Configure organization-specific preferences.
- Manage organization domain information, if required.
- Maintain organization lifecycle history.
- Generate unique organization identifiers.
- Provide organization information to dependent modules.
- Enforce tenant ownership and organization boundaries.
- Support organization-specific data isolation.

## 2.2 Excluded Responsibilities

| Responsibility | Responsible Module |
|---|---|
| Platform-wide configuration | M01 |
| Platform-wide feature flag management | M01 |
| User authentication | M03 |
| Role and permission management | M03 |
| User creation and account management | M04 |
| Instructor and learner management | M04 |
| Course creation and management | M05 |
| Learning content management | M06 |
| Learner enrollment | M07 |
| Learning progress tracking | M08 |
| Assessment management | M09 |
| Billing and payment processing | Separate billing functionality, if included in the final scope |
| Notification delivery | M13 |

## 2.3 Module Boundary

M02 owns the organization lifecycle and tenant-level information.

It does not independently manage the users belonging to an organization.

For example:

- M02 creates an organization.
- M02 maintains organization profile information.
- M02 manages organization activation status.
- M02 provides organization identifiers to other modules.
- M04 manages users belonging to the organization.
- M03 manages authentication and authorization.
- M05 manages courses belonging to the organization.

## 2.4 Organization Lifecycle States

An organization can have the following statuses:

| Status | Description |
|---|---|
| Pending | Organization registration is awaiting approval or activation |
| Active | Organization can access permitted LMS functionality |
| Inactive | Organization has been deactivated |
| Suspended | Organization access has been temporarily restricted |

Proposed state transitions:

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Active: Approve / Activate
    Pending --> Inactive: Reject / Deactivate
    Active --> Inactive: Deactivate
    Active --> Suspended: Suspend
    Inactive --> Active: Reactivate
    Suspended --> Active: Reinstate
    Suspended --> Inactive: Deactivate
```

---

# 3. Technical Architecture

## 3.1 Architecture Overview

M02 follows a layered architecture.

The request passes through the following components:

1. API Layer
2. Authentication and Authorization Middleware
3. Tenant Context Middleware
4. Controller Layer
5. Business Logic Layer
6. Repository Layer
7. Database Layer

The Tenant Context Middleware identifies the organization associated with the request and ensures that tenant-owned resources are accessed within the correct organization boundary.

## 3.2 Component Responsibilities

| Component | Responsibility |
|---|---|
| Organization Routes | Defines organization-related API endpoints |
| Organization Controller | Handles organization HTTP requests and responses |
| Organization Service | Implements organization business logic |
| Organization Repository | Handles organization database operations |
| Organization Settings Service | Manages organization-specific settings |
| Organization Settings Repository | Handles organization settings database operations |
| Tenant Context Middleware | Resolves and validates organization context |
| Tenant Isolation Service | Enforces organization-level data boundaries |
| Organization Domain Service | Manages organization domain information |
| Organization Lifecycle Service | Handles activation, deactivation and suspension |
| Organization History Service | Records organization lifecycle changes |
| Authorization Middleware | Verifies administrative permissions |

## 3.3 Proposed Folder Structure

```text
src/
│
├── modules/
│   │
│   └── organization-management/
│       │
│       ├── organization/
│       │   ├── organization.routes.js
│       │   ├── organization.controller.js
│       │   ├── organization.service.js
│       │   ├── organization.repository.js
│       │   └── organization.validator.js
│       │
│       ├── settings/
│       │   ├── organization-settings.routes.js
│       │   ├── organization-settings.controller.js
│       │   ├── organization-settings.service.js
│       │   └── organization-settings.repository.js
│       │
│       ├── domains/
│       │   ├── organization-domain.routes.js
│       │   ├── organization-domain.controller.js
│       │   ├── organization-domain.service.js
│       │   └── organization-domain.repository.js
│       │
│       ├── lifecycle/
│       │   ├── lifecycle.service.js
│       │   └── lifecycle.repository.js
│       │
│       └── history/
│           ├── organization-history.service.js
│           └── organization-history.repository.js
│
├── middleware/
│   ├── authenticate.js
│   ├── authorize.js
│   ├── tenant-context.js
│   └── error-handler.js
│
├── shared/
│   ├── database/
│   ├── errors/
│   ├── logger/
│   └── utils/
│
└── app.js
```

## 3.4 Component Descriptions

### Organization Controller

Responsible for:

- Receiving organization-related requests.
- Extracting organization identifiers.
- Calling organization service methods.
- Returning appropriate HTTP responses.
- Handling organization profile operations.

### Organization Service

Responsible for:

- Creating organizations.
- Retrieving organization details.
- Updating organization information.
- Validating organization data.
- Coordinating organization lifecycle operations.
- Managing organization-level business rules.

### Organization Repository

Responsible for:

- Inserting organization records.
- Retrieving organization records.
- Updating organization information.
- Checking organization existence.
- Retrieving organization records using filters.

### Organization Settings Service

Responsible for:

- Creating organization-specific settings.
- Retrieving organization configurations.
- Updating organization preferences.
- Validating organization-level configuration values.
- Ensuring settings belong to the correct organization.

### Tenant Context Middleware

Responsible for:

- Identifying the organization associated with a request.
- Validating the organization identifier.
- Checking whether the authenticated user belongs to the organization.
- Attaching the validated organization context to the request.
- Preventing unauthorized cross-tenant access.

### Organization Lifecycle Service

Responsible for:

- Activating organizations.
- Deactivating organizations.
- Suspending organizations.
- Reactivating organizations.
- Validating permitted status transitions.
- Recording lifecycle changes.

### Organization Domain Service

Responsible for:

- Registering organization domains.
- Validating domain information.
- Checking domain uniqueness.
- Updating domain verification status, if domain verification is supported.
- Managing organization domain records.

### Organization History Service

Responsible for:

- Recording organization status changes.
- Recording organization profile changes where required.
- Maintaining historical information.
- Retrieving organization lifecycle history.

---

# 4. Component Diagram

The following diagram illustrates how the major components of M02 interact.

```mermaid
flowchart TD
    A[Platform Administrator / Organization Administrator]
    B[Organization Routes]
    C[Authentication and Authorization]
    D[Tenant Context Middleware]
    E[Organization Controller]
    F[Organization Service]

    G[Organization Settings Service]
    H[Organization Lifecycle Service]
    I[Organization Domain Service]
    J[Organization History Service]
    K[Tenant Isolation Service]

    L[Organization Repository]
    M[Settings Repository]
    N[Domain Repository]
    O[History Repository]

    P[(PostgreSQL Database)]
    Q[M03 Authentication and Authorization]
    R[M04 User Management]
    S[Other LMS Modules]

    A --> B
    B --> C
    C --> Q
    C --> D
    D --> K
    K --> E
    E --> F

    F --> G
    F --> H
    F --> I
    F --> J

    F --> L
    G --> M
    I --> N
    J --> O

    L --> P
    M --> P
    N --> P
    O --> P

    F <--> R
    F <--> S
```

## 4.1 Diagram Explanation

1. Platform Administrators and Organization Administrators access M02 through the API.
2. Authentication and Authorization middleware verifies user access through M03.
3. Tenant Context Middleware resolves the organization context.
4. Tenant Isolation Service validates organization access.
5. Organization Controller processes the request.
6. Organization Service executes the business logic.
7. Settings Service manages organization-specific configuration.
8. Lifecycle Service manages organization status changes.
9. Domain Service manages organization domain records.
10. History Service records organization lifecycle activities.
11. Repositories communicate with PostgreSQL.
12. M02 provides organization information to other dependent LMS modules.

---

# 5. Database Design

## 5.1 Database Overview

Database: PostgreSQL

The proposed M02 implementation requires four primary tables:

1. `organizations`
2. `organization_settings`
3. `organization_domains`
4. `organization_status_history`

These tables maintain organization identity, configuration, domain information and lifecycle history.

User accounts and organization membership remain under M04.

Authentication and role assignments remain under M03 and M04 according to the final responsibility split.

## 5.2 Organizations Table

Table Name: `organizations`

Purpose:

Stores the primary information of every organization registered on the LMS platform.

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR(255) | Required organization name |
| slug | VARCHAR(150) | Required, unique organization identifier |
| description | TEXT | Optional organization description |
| email | VARCHAR(255) | Organization contact email |
| phone | VARCHAR(30) | Optional contact number |
| website | TEXT | Optional organization website |
| logo_url | TEXT | Optional organization logo reference |
| address | TEXT | Optional organization address |
| city | VARCHAR(100) | Optional city |
| state | VARCHAR(100) | Optional state |
| country | VARCHAR(100) | Optional country |
| postal_code | VARCHAR(20) | Optional postal code |
| status | VARCHAR(30) | Pending, Active, Inactive, Suspended |
| created_by | UUID | Platform Administrator user ID |
| updated_by | UUID | Last editor user ID |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| deleted_at | TIMESTAMPTZ | Optional soft deletion timestamp |

### Example Organization Record

```json
{
  "id": "organization-uuid",
  "name": "ABC Learning Institute",
  "slug": "abc-learning",
  "email": "admin@example.com",
  "status": "Active"
}
```

## 5.3 Organization Settings Table

Table Name: `organization_settings`

Purpose:

Stores configurations specific to individual organizations.

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Foreign Key referencing organizations |
| setting_key | VARCHAR(150) | Required configuration key |
| setting_value | JSONB | Required configuration value |
| setting_category | VARCHAR(100) | Configuration category |
| is_editable | BOOLEAN | Indicates whether the setting can be modified |
| updated_by | UUID | User who last updated the setting |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

### Example Organization Setting

```json
{
  "organization_id": "organization-uuid",
  "setting_key": "default_timezone",
  "setting_value": "Asia/Kolkata",
  "setting_category": "preferences"
}
```

Possible configuration categories:

- General Preferences
- Localization
- Branding
- Learning Preferences
- Organization Configuration

Note: Platform-wide settings must remain under M01.

## 5.4 Organization Domains Table

Table Name: `organization_domains`

Purpose:

Stores domains associated with organizations, where custom domains or domain-based identification are supported.

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Foreign Key referencing organizations |
| domain | VARCHAR(255) | Required domain name |
| is_primary | BOOLEAN | Indicates primary domain |
| is_verified | BOOLEAN | Indicates domain verification status |
| verification_token | TEXT | Secure verification reference, if required |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

Example:

```json
{
  "organization_id": "organization-uuid",
  "domain": "learning.example.com",
  "is_primary": true,
  "is_verified": false
}
```

Note: If custom domains are not part of the product requirements, this table and its APIs can be excluded from the initial implementation.

## 5.5 Organization Status History Table

Table Name: `organization_status_history`

Purpose:

Maintains a record of organization lifecycle changes.

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Foreign Key referencing organizations |
| previous_status | VARCHAR(30) | Previous organization status |
| new_status | VARCHAR(30) | Updated organization status |
| reason | TEXT | Optional reason for status change |
| changed_by | UUID | Administrator user ID |
| created_at | TIMESTAMPTZ | Change timestamp |

Example:

```json
{
  "organization_id": "organization-uuid",
  "previous_status": "Active",
  "new_status": "Suspended",
  "reason": "Administrative suspension",
  "changed_by": "admin-user-uuid"
}
```

## 5.6 Database Relationships

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ ORGANIZATION_SETTINGS : has
    ORGANIZATIONS ||--o{ ORGANIZATION_DOMAINS : owns
    ORGANIZATIONS ||--o{ ORGANIZATION_STATUS_HISTORY : maintains

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar email
        varchar phone
        varchar status
        uuid created_by
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    ORGANIZATION_SETTINGS {
        uuid id PK
        uuid organization_id FK
        varchar setting_key
        jsonb setting_value
        varchar setting_category
        boolean is_editable
        uuid updated_by
    }

    ORGANIZATION_DOMAINS {
        uuid id PK
        uuid organization_id FK
        varchar domain UK
        boolean is_primary
        boolean is_verified
    }

    ORGANIZATION_STATUS_HISTORY {
        uuid id PK
        uuid organization_id FK
        varchar previous_status
        varchar new_status
        text reason
        uuid changed_by
        timestamptz created_at
    }
```

## 5.7 Database Constraints

1. Every organization must have a unique UUID.
2. Organization names cannot be empty.
3. Organization slugs must be unique.
4. Every organization setting must belong to an existing organization.
5. Organization settings must have unique setting keys within the same organization.
6. Organization domains must be unique across the platform.
7. Only one primary domain should be allowed per organization.
8. Every organization status history record must reference an existing organization.
9. Organization status must be one of the permitted values.
10. Organization deletion must follow the configured retention policy.
11. Organization-owned data must retain the correct organization identifier.
12. Cross-tenant data access must be prevented.
13. Organization status changes must be recorded in the status history.
14. Organization settings must not override restricted platform-level configurations.

## 5.8 Recommended Indexes

| Index | Purpose |
|---|---|
| slug | Retrieve organizations using their unique slug |
| status | Filter organizations by lifecycle status |
| name | Support organization name searches |
| organization_id | Retrieve organization settings |
| organization_id + setting_key | Retrieve a specific organization setting |
| domain | Resolve organization using a domain |
| organization_id + created_at | Retrieve organization history |

## 5.9 Tenant Data Isolation Strategy

All organization-owned data must be associated with an `organization_id`.

Example:

```sql
SELECT *
FROM courses
WHERE organization_id = $1;
```

The organization ID must come from a validated tenant context, not blindly from user-provided request data.

The backend must enforce tenant isolation through:

- Authentication and membership validation.
- Tenant Context Middleware.
- Organization-scoped repository queries.
- Database constraints.
- PostgreSQL Row-Level Security (RLS), if adopted.

The same isolation rules must apply to read, create, update and delete operations.

---

# 6. API Design

Base URL:

```http
/api/v1
```

All organization management APIs must require authentication and appropriate permissions.

Platform-level organization management operations are restricted to Platform Administrators.

Organization-level profile and settings operations are restricted to authorized members of that organization.

## 6.1 Organization Management APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /admin/organizations | Create an organization |
| GET | /admin/organizations | List organizations |
| GET | /admin/organizations/:organizationId | Retrieve organization details |
| PATCH | /admin/organizations/:organizationId | Update organization information |
| DELETE | /admin/organizations/:organizationId | Deactivate or archive an organization |

## 6.2 Organization Lifecycle APIs

| Method | Endpoint | Description |
|---|---|---|
| PATCH | /admin/organizations/:organizationId/activate | Activate organization |
| PATCH | /admin/organizations/:organizationId/deactivate | Deactivate organization |
| PATCH | /admin/organizations/:organizationId/suspend | Suspend organization |
| PATCH | /admin/organizations/:organizationId/reactivate | Reactivate organization |
| GET | /admin/organizations/:organizationId/history | Retrieve lifecycle history |

## 6.3 Organization Settings APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /organizations/:organizationId/settings | Retrieve organization settings |
| GET | /organizations/:organizationId/settings/:key | Retrieve a specific setting |
| PATCH | /organizations/:organizationId/settings/:key | Update organization setting |

## 6.4 Organization Domain APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /admin/organizations/:organizationId/domains | Add organization domain |
| GET | /admin/organizations/:organizationId/domains | List organization domains |
| PATCH | /admin/organizations/:organizationId/domains/:domainId | Update domain information |
| DELETE | /admin/organizations/:organizationId/domains/:domainId | Remove organization domain |

These APIs are applicable only if custom organization domains are included in the approved scope.

## 6.5 Create Organization API

Endpoint:

```http
POST /api/v1/admin/organizations
```

Request:

```json
{
  "name": "ABC Learning Institute",
  "slug": "abc-learning",
  "description": "An educational organization",
  "email": "admin@example.com",
  "phone": "+911234567890",
  "website": "https://example.com",
  "city": "Coimbatore",
  "state": "Tamil Nadu",
  "country": "India"
}
```

Response:

```json
{
  "success": true,
  "message": "Organization created successfully",
  "data": {
    "id": "organization-uuid",
    "name": "ABC Learning Institute",
    "slug": "abc-learning",
    "status": "Pending",
    "created_at": "2026-11-09T08:00:00Z"
  }
}
```

## 6.6 Retrieve Organizations API

Endpoint:

```http
GET /api/v1/admin/organizations
```

Optional query parameters:

```text
?status=Active
&search=ABC
&page=1
&limit=20
```

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "organization-uuid",
      "name": "ABC Learning Institute",
      "slug": "abc-learning",
      "status": "Active"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

## 6.7 Update Organization API

Endpoint:

```http
PATCH /api/v1/admin/organizations/:organizationId
```

Request:

```json
{
  "name": "ABC Learning Academy",
  "description": "Updated organization description",
  "phone": "+919876543210"
}
```

Response:

```json
{
  "success": true,
  "message": "Organization updated successfully",
  "data": {
    "id": "organization-uuid",
    "name": "ABC Learning Academy"
  }
}
```

## 6.8 Update Organization Status API

Endpoint:

```http
PATCH /api/v1/admin/organizations/:organizationId/suspend
```

Request:

```json
{
  "reason": "Administrative suspension"
}
```

Response:

```json
{
  "success": true,
  "message": "Organization suspended successfully",
  "data": {
    "id": "organization-uuid",
    "status": "Suspended"
  }
}
```

## 6.9 Update Organization Settings API

Endpoint:

```http
PATCH /api/v1/organizations/:organizationId/settings/default_timezone
```

Request:

```json
{
  "setting_value": "Asia/Kolkata"
}
```

Response:

```json
{
  "success": true,
  "message": "Organization setting updated successfully",
  "data": {
    "setting_key": "default_timezone",
    "setting_value": "Asia/Kolkata"
  }
}
```

---

# 7. Main Workflows

## 7.1 Create Organization Workflow

1. Platform Administrator opens Organization Management.
2. Administrator selects Create Organization.
3. Administrator enters organization details.
4. Frontend sends a POST request to M02.
5. Backend verifies authentication and administrative permissions through M03.
6. Organization Service validates the submitted details.
7. Backend checks whether the organization slug already exists.
8. A unique organization UUID is generated.
9. Organization record is created in PostgreSQL.
10. Organization status is initialized as Pending or Active according to the approved onboarding policy.
11. Organization creation activity is recorded.
12. Backend returns the created organization information.

## 7.2 Update Organization Workflow

1. Administrator opens an organization profile.
2. Frontend retrieves organization details.
3. Administrator modifies permitted fields.
4. Frontend sends a PATCH request.
5. Backend verifies permissions.
6. Organization Service validates the changes.
7. Backend checks for duplicate identifiers where applicable.
8. Organization record is updated.
9. Relevant changes are recorded.
10. Updated organization information is returned.

## 7.3 Organization Activation Workflow

1. Platform Administrator opens a pending organization.
2. Administrator reviews organization information.
3. Administrator selects Activate.
4. Frontend sends an activation request.
5. Backend verifies platform administrative permissions.
6. Lifecycle Service checks whether the transition is valid.
7. Organization status is updated to Active.
8. Organization Status History record is created.
9. Backend returns the updated status.

## 7.4 Organization Suspension Workflow

1. Platform Administrator selects an organization.
2. Administrator chooses Suspend.
3. Administrator provides a suspension reason.
4. Frontend sends the suspension request.
5. Backend verifies permissions.
6. Lifecycle Service validates the current organization status.
7. Organization status is changed to Suspended.
8. Status history is recorded.
9. Tenant access checks prevent suspended organizations from accessing restricted functionality.
10. Backend returns the updated organization status.

## 7.5 Organization Settings Workflow

1. Organization Administrator opens Organization Settings.
2. Frontend requests the organization's settings.
3. Tenant Context Middleware validates the organization context.
4. Settings Service retrieves organization-specific settings.
5. Administrator modifies permitted settings.
6. Frontend sends the update request.
7. Backend validates the setting key and value.
8. Settings Repository updates the record.
9. The change is recorded where required.
10. Updated settings are returned.

## 7.6 Tenant Isolation Workflow

1. A user sends a request to access an organization-owned resource.
2. M03 verifies the user's authentication.
3. Tenant Context Middleware resolves the user's authorized organization context.
4. Backend checks organization membership and permissions through the appropriate modules.
5. The requested resource is retrieved using the validated organization ID.
6. If the resource belongs to another organization, access is rejected.
7. Authorized requests continue to the relevant business service.
8. The response contains only permitted organization data.

---

# 8. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Every organization must have a unique organization ID. |
| BR-02 | Every organization must have a valid name. |
| BR-03 | Every organization must have a unique slug. |
| BR-04 | Only Platform Administrators can create organizations. |
| BR-05 | Organization profile updates must follow role-based permissions. |
| BR-06 | Organization status must be one of the supported lifecycle states. |
| BR-07 | Only permitted status transitions are allowed. |
| BR-08 | Suspended organizations must not access restricted LMS functionality. |
| BR-09 | Inactive organizations must not access restricted LMS functionality. |
| BR-10 | Organization-specific settings must belong to the correct organization. |
| BR-11 | Organization settings must not override restricted platform-level settings. |
| BR-12 | Each organization must have logically isolated data. |
| BR-13 | Cross-tenant access must be prevented. |
| BR-14 | Every organization-owned resource must be associated with the correct organization ID. |
| BR-15 | Organization lifecycle changes must be recorded in status history. |
| BR-16 | Organization deletion must follow the approved retention and dependency policy. |
| BR-17 | Organization domain information must be unique if domain management is enabled. |
| BR-18 | Organization Administrators can only manage permitted information belonging to their own organization. |
| BR-19 | Organization membership and user account creation must remain under M04. |
| BR-20 | Authentication and permission verification must remain under M03. |

---

# 9. Error Handling

| Error Code | HTTP Status | Description |
|---|---|---|
| VALIDATION_ERROR | 400 | Invalid organization information |
| UNAUTHORIZED | 401 | User is not authenticated |
| FORBIDDEN | 403 | User lacks required permissions |
| ORGANIZATION_NOT_FOUND | 404 | Organization does not exist |
| ORGANIZATION_ALREADY_EXISTS | 409 | Organization already exists |
| DUPLICATE_SLUG | 409 | Organization slug already exists |
| INVALID_ORGANIZATION_STATUS | 400 | Invalid organization status |
| INVALID_STATUS_TRANSITION | 409 | Requested status transition is not permitted |
| ORGANIZATION_SUSPENDED | 403 | Organization access is suspended |
| ORGANIZATION_INACTIVE | 403 | Organization is inactive |
| TENANT_ACCESS_DENIED | 403 | User cannot access the requested tenant |
| SETTING_NOT_FOUND | 404 | Organization setting does not exist |
| DOMAIN_ALREADY_EXISTS | 409 | Domain is already registered |
| ORGANIZATION_HAS_DEPENDENCIES | 409 | Organization cannot be deleted due to dependent records |
| DATABASE_ERROR | 500 | Database operation failed |
| INTERNAL_SERVER_ERROR | 500 | Unexpected server error |

## 9.1 Example Error Response

```json
{
  "success": false,
  "error": {
    "code": "TENANT_ACCESS_DENIED",
    "message": "You do not have permission to access this organization's resources."
  }
}
```

---

# 10. Testing Plan

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC-01 | Platform Administrator creates an organization | Organization created |
| TC-02 | Organization created with missing name | Validation error |
| TC-03 | Create organization with duplicate slug | 409 response |
| TC-04 | Retrieve organization details | Organization information returned |
| TC-05 | Update organization profile | Profile updated |
| TC-06 | Unauthorized user creates organization | 403 response |
| TC-07 | Activate pending organization | Organization activated |
| TC-08 | Suspend active organization | Organization suspended |
| TC-09 | Reactivate suspended organization | Organization reactivated |
| TC-10 | Attempt invalid status transition | Request rejected |
| TC-11 | Retrieve organization settings | Settings returned |
| TC-12 | Update organization settings | Settings updated |
| TC-13 | Access another organization's settings | Access denied |
| TC-14 | Create organization domain | Domain created, if supported |
| TC-15 | Register duplicate organization domain | Request rejected |
| TC-16 | Retrieve organization lifecycle history | History returned |
| TC-17 | Access resources belonging to another tenant | Access denied |
| TC-18 | Suspended organization accesses restricted APIs | Access denied |
| TC-19 | Delete organization with dependent records | Deletion prevented or handled through approved archival process |
| TC-20 | Verify organization ID propagation to dependent modules | Correct tenant ID maintained |

## 10.1 Additional Testing

- Organization CRUD testing.
- Tenant isolation testing.
- Role-based access control testing.
- Organization lifecycle testing.
- Database constraint testing.
- Organization settings validation.
- Cross-tenant access security testing.
- Concurrent organization update testing.
- M02 and M04 integration testing.
- M02 and M05 integration testing.
- M02 and M06 integration testing.
- PostgreSQL Row-Level Security testing, if implemented.

---

# 11. Definition of Done

M02 is considered implementation-complete when:

- [ ] Organization creation works.
- [ ] Organization listing works.
- [ ] Organization detail retrieval works.
- [ ] Organization profile updates work.
- [ ] Organization identifiers are unique.
- [ ] Organization activation works.
- [ ] Organization deactivation works.
- [ ] Organization suspension works.
- [ ] Organization reactivation works.
- [ ] Organization lifecycle history is maintained.
- [ ] Organization settings can be retrieved.
- [ ] Organization settings can be updated.
- [ ] Tenant Context Middleware is implemented.
- [ ] Tenant-level data isolation is enforced.
- [ ] Cross-tenant access is prevented.
- [ ] Organization domain management is implemented, if required.
- [ ] Integration with M03 is completed.
- [ ] Integration with M04 is completed.
- [ ] Organization identifiers are correctly passed to dependent modules.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Tenant isolation tests pass.
- [ ] API documentation is available.
- [ ] Team review and technical approval are completed.

---

# 12. Pending Decisions

The following items require confirmation before implementation.

| No. | Decision | Current Proposal | Status |
|---|---|---|---|
| 1 | Organization onboarding | Platform Administrator creates organizations | Pending |
| 2 | Organization approval | Pending status followed by activation | Pending |
| 3 | Tenant architecture | Shared database with logical tenant isolation | Proposed |
| 4 | Organization identifier | UUID | Proposed |
| 5 | Organization slug | Unique organization identifier | Proposed |
| 6 | Organization settings | Organization-specific configurable settings | Pending |
| 7 | Custom organization domains | Optional domain management | Pending |
| 8 | Domain verification | Verification workflow if custom domains are supported | Pending |
| 9 | Organization deactivation | Restrict access without deleting records | Pending |
| 10 | Organization suspension | Temporarily restrict access | Pending |
| 11 | Organization deletion | Soft deletion or archival with dependency checks | Pending |
| 12 | Tenant isolation mechanism | Middleware, scoped queries and optional PostgreSQL RLS | Pending |
| 13 | Organization Admin assignment | Managed through M04 and M03 | Pending |
| 14 | Organization-specific feature overrides | Optional integration with M01 | Pending |
| 15 | Organization audit history | Lifecycle history maintained in M02 | Pending |

---

# 13. Document Review and Approval

| Role | Responsibility | Approval |
|---|---|---|
| Product / Project Team | Validate organization requirements and lifecycle rules | Pending |
| Backend Developer | Review architecture, APIs and database design | Pending |
| Frontend Developer | Review organization management interface and API contracts | Pending |
| QA Engineer | Review functional and tenant isolation test cases | Pending |
| Technical Lead | Approve technical design | Pending |

---

**End of Document**

*TETRAVATE LMS – M02 Organization / Tenant Management LLD*

*Version 1.0 – Draft pending team review and approval.*
