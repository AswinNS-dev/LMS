# TETRAVATE LMS – M05 Course Management
## Low-Level Design (LLD)

| Document Detail | Value |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M05 |
| Module Name | Course Management |
| Document Type | Low-Level Design |
| Version | 1.0 |
| Status | Draft – Pending Team Approval |
| Backend | Node.js + Express |
| Database | PostgreSQL (Proposed) |
| Architecture | Layered Modular Architecture |

---

# Table of Contents

| No. | Section | Description |
|---|---|---|
| 1 | [Module Overview](#1-module-overview) | Purpose and scope of M05 |
| 2 | [Module Responsibilities](#2-module-responsibilities) | Included and excluded responsibilities |
| 3 | [Technical Architecture](#3-technical-architecture) | Backend architecture and folder structure |
| 4 | [Database Design](#4-database-design) | Tables, columns, and relationships |
| 5 | [API Design](#5-api-design) | Endpoints and request/response structures |
| 6 | [Publishing Workflow](#6-publishing-workflow) | M05 and M06 integration |
| 7 | [Course Lifecycle](#7-course-lifecycle) | Course status and transitions |
| 8 | [Authorization Rules](#8-authorization-rules) | Role-based permissions |
| 9 | [Business Rules](#9-business-rules) | Module-specific rules |
| 10 | [Error Handling](#10-error-handling) | Error codes and HTTP responses |
| 11 | [Testing Plan](#11-testing-plan) | Functional and integration test cases |
| 12 | [Definition of Done](#12-definition-of-done) | Completion criteria |
| 13 | [Pending Decisions](#13-pending-decisions) | Items requiring team confirmation |

[Component Diagram](https://github.com/Tetravate/LMS/blob/main/Designs/Low%20Level%20Design/M05-Course_Management/Component_Diagram.png) </br>
[ER Diagram](https://github.com/Tetravate/LMS/blob/main/Designs/Low%20Level%20Design/M05-Course_Management/ER_Diagram.png)

---

# 1. Module Overview

## 1.1 Purpose

The Course Management module allows organizations to create, organize, manage, publish, and archive courses within their LMS workspace.

It provides the foundation for organizing learning content and making courses available to learners.

## 1.2 Finalized Technical and Functional Decisions

| Area | Final Decision |
|---|---|
| Backend | Node.js + Express |
| Course Creators | Organization Admin and Instructor |
| Publishing Condition | At least one module and one lesson |
| Categories | Organization-specific |
| Database | PostgreSQL (Proposed) |
| Architecture | Layered Modular Architecture |
| Course Statuses | Draft, Published, Archived |

## 1.3 Primary Users

- Organization Admin
- Instructor

## 1.4 Module Dependencies

| Module ID | Module Name | Dependency |
|---|---|---|
| M02 | Organization Management | Organization and tenant information |
| M03 | Authentication & Authorization | Authentication and permissions |
| M04 | User Management | User identity and organization membership |
| M06 | Learning Content Management | Module and lesson validation |
| M07 | Enrollment Management | Course enrollment information |
| M08 | Learning Progress Management | Historical learner progress |
| M09 | Assessment Management | Course assessment association |

---

# 2. Module Responsibilities

## 2.1 Included Responsibilities

- Create courses.
- View course details.
- List organization courses.
- Update course information.
- Assign organization-specific categories.
- Publish eligible courses.
- Archive courses.
- Restore archived courses.
- Enforce organization-level access.
- Validate course publishing requirements.

## 2.2 Excluded Responsibilities

| Responsibility | Responsible Module |
|---|---|
| Creating modules and lessons | M06 |
| Managing learning materials | M06 |
| Uploading learning content | M06 |
| Enrolling learners | M07 |
| Tracking learning progress | M08 |
| Creating assessments | M09 |
| Evaluating learner performance | M10 |
| AI-generated course content | M11 |

## 2.3 Module Boundary

M05 manages course-level information and lifecycle operations.

M06 manages the internal structure of courses, including modules and lessons.

M05 communicates with M06 to verify content completeness before publishing a course.

M05 must not directly manage M06 database tables.

---

# 3. Technical Architecture

## 3.1 Architecture Overview

M05 follows a layered architecture.

The request passes through the following components:

1. API Layer
2. Business Logic Layer
3. Data Access Layer
4. Database Layer

### Component Responsibilities

| Component | Responsibility |
|---|---|
| Course Routes | Defines API endpoints |
| Course Controller | Handles HTTP requests and responses |
| Course Service | Implements business logic |
| Course Repository | Handles database operations |
| Course Validator | Validates incoming data |
| Course Policy | Checks course-specific permissions |
| Authentication Middleware | Verifies logged-in users |
| Authorization Middleware | Checks roles and permissions |
| Error Handler | Handles application errors |

## 3.2 Proposed Folder Structure

```text
src/
│
├── modules/
│   │
│   └── course/
│       ├── course.routes.js
│       ├── course.controller.js
│       ├── course.service.js
│       ├── course.repository.js
│       ├── course.validator.js
│       ├── course.policy.js
│       └── course.constants.js
│
├── middleware/
│   ├── authenticate.js
│   ├── authorize.js
│   └── error-handler.js
│
├── shared/
│   ├── database/
│   ├── errors/
│   └── utils/
│
└── app.js
```

## 3.3 Component Descriptions

### Course Routes

Responsible for defining course-related endpoints and connecting them to controllers.

### Course Controller

Responsible for:
- Receiving HTTP requests.
- Extracting request parameters.
- Calling service methods.
- Returning appropriate responses.

Controllers should not contain business logic.

### Course Service

Responsible for:
- Creating courses.
- Updating courses.
- Publishing courses.
- Archiving courses.
- Restoring courses.
- Validating course lifecycle transitions.
- Communicating with M06 for publishing validation.

### Course Repository

Responsible for:
- Creating course records.
- Retrieving course records.
- Updating course records.
- Retrieving categories.
- Executing organization-scoped database queries.

### Course Validator

Responsible for validating:
- Course title.
- Description.
- Category ID.
- Difficulty level.
- Thumbnail URL.

### Course Policy

Responsible for checking:
- Course ownership.
- Organization membership.
- User permissions.
- Course modification access.

---

# 4. Database Design

## 4.1 Database Overview

Database: PostgreSQL

The initial M05 implementation requires two primary tables:

1. `courses`
2. `course_categories`

## 4.2 Courses Table

Table Name: `courses`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Required, owning organization |
| title | VARCHAR(255) | Required |
| description | TEXT | Optional |
| category_id | UUID | Required, course category |
| difficulty_level | VARCHAR(30) | Beginner, Intermediate, Advanced |
| status | VARCHAR(20) | Draft, Published, Archived |
| thumbnail_url | TEXT | Optional |
| created_by | UUID | Required, creator user ID |
| updated_by | UUID | Last editor |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |
| published_at | TIMESTAMPTZ | Null until published |
| archived_at | TIMESTAMPTZ | Null until archived |

## 4.3 Course Categories Table

Table Name: `course_categories`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Required, owning organization |
| name | VARCHAR(100) | Required |
| description | TEXT | Optional |
| is_active | BOOLEAN | Default true |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 4.4 Database Relationships

```text
ORGANIZATION
     |
     | 1
     |
     | N
COURSE_CATEGORIES
     |
     | 1
     |
     | N
   COURSES
```

Each organization can have multiple categories and courses.

Each course belongs to one organization and one category.

Each category belongs to one organization.

## 4.5 Database Constraints

1. Every course must belong to an organization.
2. Every category must belong to an organization.
3. A course category must belong to the same organization as the course.
4. A course creator must be an active member of that organization.
5. Course queries must always be scoped to the authenticated organization.
6. Category names should be unique within an organization, if approved as a product rule.
7. Use composite foreign keys or equivalent constraints to prevent cross-organization category assignment.

## 4.6 Recommended Indexes

| Index | Purpose |
|---|---|
| organization_id | Retrieve organization courses |
| organization_id + status | Filter courses by status |
| organization_id + category_id | Filter courses by category |
| created_by | Retrieve courses created by a user |

---

# 5. API Design

Base URL:

```text
/api/v1
```

## 5.1 Course APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /courses | Create course |
| GET | /courses | List courses |
| GET | /courses/:id | Get course details |
| PATCH | /courses/:id | Update course |
| POST | /courses/:id/publish | Publish course |
| POST | /courses/:id/archive | Archive course |
| POST | /courses/:id/restore | Restore archived course |

## 5.2 Category APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /course-categories | List organization categories |
| POST | /course-categories | Create category |
| PATCH | /course-categories/:id | Update category |
| PATCH | /course-categories/:id/deactivate | Deactivate category |

## 5.3 Create Course API

Endpoint:

```http
POST /api/v1/courses
```

Request:

```json
{
  "title": "Introduction to Python",
  "description": "Learn Python programming from the basics.",
  "category_id": "category-uuid",
  "difficulty_level": "Beginner",
  "thumbnail_url": "https://example.com/python.jpg"
}
```

The backend obtains `organization_id` and `created_by` from the authenticated user context.

These values must not be trusted from the client request.

Response:

```json
{
  "success": true,
  "message": "Course created successfully",
  "data": {
    "id": "course-uuid",
    "title": "Introduction to Python",
    "status": "Draft",
    "difficulty_level": "Beginner"
  }
}
```

## 5.4 Publish Course API

Endpoint:

```http
POST /api/v1/courses/:id/publish
```

The API does not accept course content in the request body.

The backend must:

1. Verify the user's authentication.
2. Verify publishing permissions.
3. Retrieve the course.
4. Check that its status is Draft.
5. Request content validation from M06.
6. Verify at least one module and one lesson exist.
7. Update the course status to Published.
8. Record the publication timestamp.
9. Return the updated course.

---

# 6. Publishing Workflow

## 6.1 Publishing Requirement

A course can only be published when:

- At least one module exists.
- At least one lesson exists within the course.

This validation is performed through M06.

## 6.2 Workflow

```text
Instructor / Organization Admin
              |
              v
       Clicks Publish
              |
              v
       M05 Course Service
              |
              v
     Verify User Permission
              |
              v
       Check Course Status
              |
              v
       Contact M06 Service
              |
              v
    Check Module and Lesson Count
              |
          +---+---+
          |       |
          v       v
       Valid    Invalid
          |       |
          v       v
    Publish    Reject Request
     Course       |
          |       v
          v    Remains Draft
    Status =
    Published
```

## 6.3 M06 Integration Contract

M05 depends on an interface provided by M06.

Expected interface:

```javascript
contentStructureService.getCourseStructureSummary({
    organizationId,
    courseId
});
```

Expected response:

```json
{
  "moduleCount": 2,
  "lessonCount": 5
}
```

M05 validation:

```javascript
if (
    summary.moduleCount < 1 ||
    summary.lessonCount < 1
) {
    throw new AppError(
        "COURSE_CONTENT_INCOMPLETE",
        "Add at least one module and one lesson before publishing."
    );
}
```

## 6.4 Integration Rules

1. M05 must not directly access M06 database tables.
2. M06 should expose a defined service interface or internal API.
3. M05 must verify the content structure before publishing.
4. Content validation must be performed at publication time.
5. M06 must prevent removal of the last required module or lesson while a course is Published, unless an approved unpublishing workflow is followed.
6. Publishing must handle concurrent updates safely.

---

# 7. Course Lifecycle

## 7.1 Course Statuses

| Status | Description |
|---|---|
| Draft | Course is being created or edited |
| Published | Course is published and available according to access rules |
| Archived | Course is no longer available for new learning activity according to policy |

## 7.2 Status Transitions

| Current Status | Action | New Status |
|---|---|---|
| New | Create | Draft |
| Draft | Edit | Draft |
| Draft | Publish with valid content | Published |
| Draft | Publish with incomplete content | Rejected |
| Published | Edit allowed fields | Published |
| Published | Archive | Archived |
| Archived | Restore | Draft |

## 7.3 Lifecycle Rules

1. Newly created courses must start as Draft.
2. Only Draft courses can be published.
3. Publishing requires at least one module and one lesson.
4. Archived courses cannot be edited until restored.
5. Restored courses return to Draft.
6. Restored courses must pass publishing validation again.
7. Archiving must not permanently delete historical learner data.

---

# 8. Authorization Rules

## 8.1 Role Permissions

| Action | Organization Admin | Instructor |
|---|---|---|
| Create course | Yes | Yes |
| View organization courses | Yes | Subject to assigned access policy |
| Edit own course | Yes | Yes |
| Edit another instructor's course | Yes | No, unless explicitly granted |
| Publish own course | Yes | Yes |
| Archive course | Yes | Own course, subject to policy |
| Manage categories | Yes | No |

## 8.2 Authorization Requirements

1. Users must be authenticated before accessing M05 endpoints.
2. Users must belong to the organization associated with the course.
3. Organization Admins have organization-level management permissions.
4. Instructors can manage courses according to their assigned permissions.
5. Cross-organization course access must be rejected.
6. Authorization must be checked in the backend, not only in the frontend.

---

# 9. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only Organization Admins and Instructors can create courses. |
| BR-02 | Every course must belong to one organization. |
| BR-03 | Course title cannot be empty. |
| BR-04 | Category must belong to the same organization as the course. |
| BR-05 | New courses must start with Draft status. |
| BR-06 | Only Draft courses can be published. |
| BR-07 | Publishing requires at least one module and one lesson. |
| BR-08 | Only authorized users can edit or archive a course. |
| BR-09 | Archived courses cannot be edited until restored. |
| BR-10 | Archiving must preserve learner progress and assessment history. |
| BR-11 | Deactivated categories cannot be assigned to new courses. |
| BR-12 | Users cannot access courses belonging to another organization. |

---

# 10. Error Handling

| Error Code | HTTP Status | Description |
|---|---|---|
| VALIDATION_ERROR | 400 | Invalid request data |
| UNAUTHORIZED | 401 | User is not authenticated |
| FORBIDDEN | 403 | User lacks permission |
| COURSE_NOT_FOUND | 404 | Course does not exist or is not accessible |
| CATEGORY_NOT_FOUND | 404 | Category does not exist or is inaccessible |
| COURSE_CONTENT_INCOMPLETE | 422 | Publishing requirements not met |
| INVALID_COURSE_STATUS | 409 | Action is not allowed in current status |
| DUPLICATE_CATEGORY | 409 | Category name already exists in organization |
| INTERNAL_SERVER_ERROR | 500 | Unexpected server error |

## 10.1 Example Error Response

```json
{
  "success": false,
  "error": {
    "code": "COURSE_CONTENT_INCOMPLETE",
    "message": "Add at least one module and one lesson before publishing."
  }
}
```

---

# 11. Testing Plan

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC-01 | Admin creates a course | Course created |
| TC-02 | Instructor creates a course | Course created |
| TC-03 | Unauthorized user creates a course | 403 response |
| TC-04 | Course created without title | 400 response |
| TC-05 | Course assigned another organization's category | Request rejected |
| TC-06 | Draft course updated | Course updated |
| TC-07 | Publish course with no modules | Publishing rejected |
| TC-08 | Publish course with modules but no lessons | Publishing rejected |
| TC-09 | Publish course with at least one module and lesson | Course published |
| TC-10 | Archive a published course | Course archived |
| TC-11 | Restore an archived course | Course becomes Draft |
| TC-12 | Access another organization's course | Access denied |
| TC-13 | Remove the last lesson from a published course | Operation prevented or approved unpublishing workflow initiated |

## 11.1 Additional Testing

- API validation testing.
- Database constraint testing.
- Tenant isolation testing.
- Authorization testing.
- Pagination and filtering testing.
- Concurrent publishing testing.
- Duplicate request testing.
- Database failure handling.
- M05 and M06 integration testing.

---

# 12. Definition of Done

M05 is considered implementation-complete when:

- [ ] Course creation works for Organization Admin and Instructor.
- [ ] Course listing works.
- [ ] Course detail retrieval works.
- [ ] Course editing follows the authorization policy.
- [ ] Organization-specific category management works.
- [ ] Tenant isolation is enforced.
- [ ] Publishing checks M06 for at least one module and one lesson.
- [ ] Course lifecycle transitions are enforced.
- [ ] API validation is implemented.
- [ ] Error handling is implemented.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] API documentation is available.
- [ ] M05 and M06 integration is tested.
- [ ] Team review and approval are completed.

---

# 13. Pending Decisions

The following items need team confirmation before implementation.

| No. | Decision | Current Proposal | Status |
|---|---|---|---|
| 1 | Instructor course visibility | Assigned courses and own courses | Pending |
| 2 | Instructor archive permission | Can archive own courses, subject to policy | Pending |
| 3 | Editing Published courses | Allow only approved fields or require unpublishing | Pending |
| 4 | Category name uniqueness | Unique within each organization | Pending |
| 5 | M05–M06 communication | Internal service interface or internal API | Pending |
| 6 | Published course content changes | Prevent removal of the last required module or lesson | Pending |

---

# Document Review and Approval

| Role | Responsibility | Approval |
|---|---|---|
| Product / Project Team | Validate requirements and business rules | Pending |
| Backend Developer | Review architecture, APIs, and database design | Pending |
| Frontend Developer | Review API contracts and workflows | Pending |
| QA Engineer | Review test scenarios | Pending |
| Technical Lead | Approve technical design | Pending |

---

**End of Document**

*TETRAVATE LMS – M05 Course Management LLD*

*Version 1.0 – Draft pending team review and approval.*
