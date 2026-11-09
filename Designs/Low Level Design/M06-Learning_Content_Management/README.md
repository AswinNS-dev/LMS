# TETRAVATE LMS – M06 Learning Content Management
## Low-Level Design (LLD)

| Document Detail | Value |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M06 |
| Module Name | Learning Content Management |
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
| 1 | [Module Overview](#1-module-overview) | Purpose, scope, and dependencies |
| 2 | [Module Responsibilities](#2-module-responsibilities) | Included and excluded responsibilities |
| 3 | [Technical Architecture](#3-technical-architecture) | Backend architecture and folder structure |
| 4 | [Component Diagram](#4-component-diagram) | Internal component interactions |
| 5 | [Database Design](#5-database-design) | Tables, columns, and relationships |
| 6 | [API Design](#6-api-design) | Endpoints and request/response structures |
| 7 | [Main Workflows](#7-main-workflows) | Module creation, lesson creation, and content management |
| 8 | [Business Rules](#8-business-rules) | Module-specific rules |
| 9 | [Error Handling](#9-error-handling) | Error codes and HTTP responses |
| 10 | [Testing Plan](#10-testing-plan) | Functional and integration test cases |
| 11 | [Definition of Done](#11-definition-of-done) | Completion criteria |
| 12 | [Pending Decisions](#12-pending-decisions) | Items requiring team confirmation |

---

# 1. Module Overview

## 1.1 Purpose

The Learning Content Management module allows Organization Admins and Instructors to organize course content into modules and lessons.

It provides the structure through which learning materials are added and presented to learners.

A course contains multiple modules, and each module contains multiple lessons. Lessons can contain different types of learning materials, such as text, videos, documents, and external links.

## 1.2 Proposed Technical and Functional Decisions

| Area | Proposed Decision |
|---|---|
| Backend | Node.js + Express |
| Course Structure | Course → Modules → Lessons |
| Content Types | Text, Video, PDF/Documents, External Links |
| Database | PostgreSQL |
| File Storage | Object storage (provider to be selected) |
| Architecture | Layered Modular Architecture |
| Content Ownership | Organization-specific |
| Ordering | Custom module and lesson ordering |

## 1.3 Primary Users

- Organization Admin
- Instructor

## 1.4 Module Dependencies

| Module ID | Module Name | Dependency |
|---|---|---|
| M02 | Organization Management | Organization and tenant information |
| M03 | Authentication & Authorization | Authentication and permissions |
| M04 | User Management | User identity and organization membership |
| M05 | Course Management | Course information and lifecycle |
| M08 | Learning Progress Management | Lesson completion and progress integration |
| M09 | Assessment Management | Assessment association, if applicable |
| M11 | AI Management | AI-generated learning content integration, if applicable |

---

# 2. Module Responsibilities

## 2.1 Included Responsibilities

- Create modules within a course.
- View modules associated with a course.
- Update module details.
- Delete modules according to course and learning-history policies.
- Arrange module order.
- Create lessons within modules.
- Update lesson details.
- Delete lessons according to content and learning-history policies.
- Arrange lesson order.
- Add text-based learning materials.
- Add video content or video links.
- Attach PDF and document files.
- Add external learning resource links.
- Manage lesson content availability.
- Provide course structure information to M05.
- Support learner access to published course content.

## 2.2 Excluded Responsibilities

| Responsibility | Responsible Module |
|---|---|
| Creating and managing courses | M05 |
| Publishing and archiving courses | M05 |
| Enrolling learners | M07 |
| Tracking lesson completion | M08 |
| Creating quizzes and assessments | M09 |
| Evaluating learner performance | M10 |
| AI-generated content creation | M11 |
| Personalized learning recommendations | M12 |

## 2.3 Module Boundary

M06 owns the internal learning structure of a course.

M05 owns course-level details and course lifecycle operations.

M06 must provide course structure information to M05 so that M05 can verify whether a course contains at least one module and one lesson before publishing.

M06 must not independently publish or archive courses.

---

# 3. Technical Architecture

## 3.1 Architecture Overview

M06 follows a layered architecture.

The request passes through the following components:

1. API Layer
2. Business Logic Layer
3. Data Access Layer
4. File Storage Layer
5. Database Layer

### Component Responsibilities

| Component | Responsibility |
|---|---|
| Module Routes | Defines module-related API endpoints |
| Module Controller | Handles module HTTP requests and responses |
| Module Service | Implements module business logic |
| Module Repository | Handles module database operations |
| Lesson Controller | Handles lesson HTTP requests and responses |
| Lesson Service | Implements lesson business logic |
| Lesson Repository | Handles lesson database operations |
| Content Service | Manages learning material information |
| Content Repository | Handles learning material database operations |
| File Storage Service | Uploads and manages document and video files |
| Content Validator | Validates content types and metadata |
| Content Policy | Checks content access permissions |

## 3.2 Proposed Folder Structure

```text
src/
│
├── modules/
│   │
│   └── learning-content/
│       │
│       ├── module/
│       │   ├── module.routes.js
│       │   ├── module.controller.js
│       │   ├── module.service.js
│       │   ├── module.repository.js
│       │   └── module.validator.js
│       │
│       ├── lesson/
│       │   ├── lesson.routes.js
│       │   ├── lesson.controller.js
│       │   ├── lesson.service.js
│       │   ├── lesson.repository.js
│       │   └── lesson.validator.js
│       │
│       ├── content/
│       │   ├── content.service.js
│       │   ├── content.repository.js
│       │   ├── content.validator.js
│       │   └── content.constants.js
│       │
│       └── storage/
│           └── file-storage.service.js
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

### Module Controller

Responsible for:
- Receiving module-related requests.
- Extracting course and module identifiers.
- Calling module service methods.
- Returning appropriate HTTP responses.

### Module Service

Responsible for:
- Creating modules.
- Updating module information.
- Deleting modules.
- Retrieving course modules.
- Managing module ordering.
- Validating course ownership and permissions.

### Lesson Controller

Responsible for:
- Receiving lesson-related requests.
- Extracting module and lesson identifiers.
- Calling lesson service methods.
- Returning appropriate responses.

### Lesson Service

Responsible for:
- Creating lessons.
- Updating lessons.
- Deleting lessons.
- Retrieving lessons.
- Managing lesson ordering.
- Validating module and course relationships.

### Content Service

Responsible for:
- Adding learning materials.
- Updating learning material metadata.
- Removing learning materials.
- Managing content types.
- Associating content with lessons.

### File Storage Service

Responsible for:
- Uploading supported files.
- Generating secure file references.
- Retrieving file metadata.
- Removing files when deletion is permitted.
- Integrating with the selected object storage provider.

### Content Validator

Responsible for validating:
- Content type.
- File extension.
- MIME type.
- File size.
- Required content fields.
- External resource URL format.

---

# 4. Component Diagram

The following diagram shows how the major components of M06 interact.

```mermaid
flowchart TD
    A[Instructor / Organization Admin]
    B[Module Routes]
    C[Module Controller]
    D[Module Service]
    E[Lesson Controller]
    F[Lesson Service]
    G[Content Service]
    H[Module / Lesson / Content Repositories]
    I[(PostgreSQL Database)]
    J[File Storage Service]
    K[(Object Storage)]
    L[Authentication & Authorization]
    M[M05 Course Management]

    A --> B
    B --> L
    L --> C
    C --> D
    D --> H
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    G --> J
    J --> K
    D <--> M
```

### Diagram Explanation

1. Users access M06 through its API routes.
2. Authentication and authorization middleware verifies user access.
3. Controllers pass requests to the appropriate services.
4. Services implement the learning content business rules.
5. Repositories communicate with PostgreSQL.
6. File Storage Service manages uploaded learning materials.
7. M06 provides course structure information to M05.

---

# 5. Database Design

## 5.1 Database Overview

Database: PostgreSQL

The proposed M06 implementation requires three primary tables:

1. `course_modules`
2. `lessons`
3. `lesson_contents`

Uploaded files are stored in object storage. The database stores their metadata and storage references, not the actual file contents.

## 5.2 Course Modules Table

Table Name: `course_modules`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Required, owning organization |
| course_id | UUID | Required, associated course |
| title | VARCHAR(255) | Required |
| description | TEXT | Optional |
| position | INTEGER | Required, module ordering |
| created_by | UUID | Required, creator user ID |
| updated_by | UUID | Last editor |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 5.3 Lessons Table

Table Name: `lessons`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Required, owning organization |
| module_id | UUID | Required, associated module |
| title | VARCHAR(255) | Required |
| description | TEXT | Optional |
| position | INTEGER | Required, lesson ordering |
| status | VARCHAR(20) | Draft, Published |
| created_by | UUID | Required, creator user ID |
| updated_by | UUID | Last editor |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 5.4 Lesson Contents Table

Table Name: `lesson_contents`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Required, owning organization |
| lesson_id | UUID | Required, associated lesson |
| content_type | VARCHAR(30) | Text, Video, Document, External Link |
| title | VARCHAR(255) | Optional display title |
| content_text | TEXT | Text content, where applicable |
| storage_key | TEXT | Object storage reference, where applicable |
| external_url | TEXT | External resource URL, where applicable |
| mime_type | VARCHAR(150) | Uploaded file MIME type |
| file_size | BIGINT | Uploaded file size in bytes |
| position | INTEGER | Content ordering within lesson |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 5.5 Database Relationships

```mermaid
erDiagram
    ORGANIZATION ||--o{ COURSE_MODULES : owns
    COURSE ||--o{ COURSE_MODULES : contains
    COURSE_MODULES ||--o{ LESSONS : contains
    LESSONS ||--o{ LESSON_CONTENTS : contains

    COURSE_MODULES {
        uuid id PK
        uuid organization_id FK
        uuid course_id FK
        varchar title
        integer position
    }

    LESSONS {
        uuid id PK
        uuid organization_id FK
        uuid module_id FK
        varchar title
        integer position
        varchar status
    }

    LESSON_CONTENTS {
        uuid id PK
        uuid organization_id FK
        uuid lesson_id FK
        varchar content_type
        text storage_key
        text external_url
        integer position
    }
```

## 5.6 Database Constraints

1. Every module must belong to one course.
2. Every lesson must belong to one module.
3. Every learning content record must belong to one lesson.
4. Organization IDs must match across the course, module, lesson, and content hierarchy.
5. Module positions must be unique within a course.
6. Lesson positions must be unique within a module.
7. Content positions must be unique within a lesson.
8. Only supported content types can be stored.
9. File metadata must be validated before saving.
10. Cross-organization content access must be prevented.

## 5.7 Recommended Indexes

| Index | Purpose |
|---|---|
| course_id | Retrieve modules belonging to a course |
| organization_id + course_id | Organization-scoped module retrieval |
| module_id | Retrieve lessons belonging to a module |
| organization_id + module_id | Organization-scoped lesson retrieval |
| lesson_id | Retrieve content belonging to a lesson |
| module_id + position | Retrieve modules in order |
| module_id + position | Retrieve lessons in order |

---

# 6. API Design

Base URL:

```text
/api/v1
```

## 6.1 Module APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /courses/:courseId/modules | Create module |
| GET | /courses/:courseId/modules | List course modules |
| GET | /modules/:moduleId | Get module details |
| PATCH | /modules/:moduleId | Update module |
| DELETE | /modules/:moduleId | Delete module |
| PATCH | /courses/:courseId/modules/reorder | Reorder modules |

## 6.2 Lesson APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /modules/:moduleId/lessons | Create lesson |
| GET | /modules/:moduleId/lessons | List module lessons |
| GET | /lessons/:lessonId | Get lesson details |
| PATCH | /lessons/:lessonId | Update lesson |
| DELETE | /lessons/:lessonId | Delete lesson |
| PATCH | /modules/:moduleId/lessons/reorder | Reorder lessons |

## 6.3 Learning Content APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /lessons/:lessonId/contents | Add learning content |
| GET | /lessons/:lessonId/contents | List lesson contents |
| PATCH | /contents/:contentId | Update learning content |
| DELETE | /contents/:contentId | Delete learning content |

## 6.4 Course Structure API

This API provides M05 with the information required to validate course publishing.

| Method | Endpoint | Description |
|---|---|---|
| GET | /internal/courses/:courseId/structure-summary | Get module and lesson counts |

The internal endpoint must only be accessible through an authenticated and authorized internal service connection.

## 6.5 Create Module API

Endpoint:

```http
POST /api/v1/courses/:courseId/modules
```

Request:

```json
{
  "title": "Introduction to Programming",
  "description": "Learn the fundamentals of programming."
}
```

Response:

```json
{
  "success": true,
  "message": "Module created successfully",
  "data": {
    "id": "module-uuid",
    "course_id": "course-uuid",
    "title": "Introduction to Programming",
    "position": 1
  }
}
```

## 6.6 Create Lesson API

Endpoint:

```http
POST /api/v1/modules/:moduleId/lessons
```

Request:

```json
{
  "title": "What is Programming?",
  "description": "Introduction to programming concepts."
}
```

Response:

```json
{
  "success": true,
  "message": "Lesson created successfully",
  "data": {
    "id": "lesson-uuid",
    "module_id": "module-uuid",
    "title": "What is Programming?",
    "position": 1,
    "status": "Draft"
  }
}
```

## 6.7 Add Learning Content API

Endpoint:

```http
POST /api/v1/lessons/:lessonId/contents
```

For text content:

```json
{
  "content_type": "Text",
  "title": "Introduction",
  "content_text": "Programming is the process of creating instructions for computers."
}
```

For video content:

```json
{
  "content_type": "Video",
  "title": "Programming Basics",
  "external_url": "https://example.com/video"
}
```

For external links:

```json
{
  "content_type": "External Link",
  "title": "Additional Reading",
  "external_url": "https://example.com/learning-resource"
}
```

For uploaded documents, the backend should use a secure upload workflow and save the resulting storage reference in `lesson_contents`.

---

# 7. Main Workflows

## 7.1 Create Module Workflow

1. Instructor or Organization Admin opens a course.
2. User selects Add Module.
3. User enters module title and description.
4. Frontend sends a POST request to M06.
5. Backend verifies authentication and authorization.
6. Backend verifies the course belongs to the user's organization.
7. Backend validates the module details.
8. Backend determines the next module position.
9. Module record is saved in PostgreSQL.
10. Backend returns the created module.

## 7.2 Create Lesson Workflow

1. User opens an existing module.
2. User selects Add Lesson.
3. User enters lesson title and description.
4. Frontend sends a POST request to M06.
5. Backend verifies permissions.
6. Backend verifies the module and course relationship.
7. Backend validates the lesson details.
8. Backend determines the next lesson position.
9. Lesson record is saved.
10. Backend returns the created lesson.

## 7.3 Add Learning Material Workflow

1. User opens an existing lesson.
2. User selects the required content type.
3. User enters text, a video URL, an external link, or uploads a document.
4. Frontend sends the content to the backend.
5. Backend validates the content type and required fields.
6. For uploaded files, the storage service validates and uploads the file.
7. Backend saves the content metadata and storage reference.
8. Backend returns the saved learning content.

## 7.4 Course Structure Summary Workflow

M05 requires this workflow before publishing a course.

1. M05 requests the structure summary for a course.
2. M06 verifies the course and organization relationship.
3. M06 counts the modules belonging to the course.
4. M06 counts the lessons belonging to those modules.
5. M06 returns the counts to M05.
6. M05 determines whether the publishing condition is satisfied.

Expected response:

```json
{
  "course_id": "course-uuid",
  "module_count": 2,
  "lesson_count": 5
}
```

Publishing validation:

- Module count must be at least 1.
- Lesson count must be at least 1.

If either condition fails, M05 must reject publishing.

---

# 8. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only authorized Organization Admins and Instructors can create modules and lessons. |
| BR-02 | Every module must belong to an existing course. |
| BR-03 | Every lesson must belong to an existing module. |
| BR-04 | Every learning material record must belong to an existing lesson. |
| BR-05 | Module and lesson titles cannot be empty. |
| BR-06 | Modules must be arranged within their course. |
| BR-07 | Lessons must be arranged within their module. |
| BR-08 | Only supported content types can be added. |
| BR-09 | Uploaded files must pass file type and size validation. |
| BR-10 | Organization-level access must be enforced for all content operations. |
| BR-11 | M06 must provide accurate module and lesson counts to M05. |
| BR-12 | A published course must retain at least one module and one lesson. |
| BR-13 | Deletion must preserve historical learning records where required by M08 or other dependent modules. |
| BR-14 | Content belonging to one organization must not be accessible to another organization. |

---

# 9. Error Handling

| Error Code | HTTP Status | Description |
|---|---|---|
| VALIDATION_ERROR | 400 | Invalid request data |
| UNAUTHORIZED | 401 | User is not authenticated |
| FORBIDDEN | 403 | User lacks permission |
| COURSE_NOT_FOUND | 404 | Course does not exist or is inaccessible |
| MODULE_NOT_FOUND | 404 | Module does not exist or is inaccessible |
| LESSON_NOT_FOUND | 404 | Lesson does not exist or is inaccessible |
| CONTENT_NOT_FOUND | 404 | Learning content does not exist |
| INVALID_CONTENT_TYPE | 400 | Unsupported content type |
| FILE_TOO_LARGE | 413 | Uploaded file exceeds the permitted size |
| INVALID_FILE_TYPE | 415 | Unsupported file format |
| CONTENT_IN_USE | 409 | Content cannot be deleted due to dependencies |
| INVALID_CONTENT_OPERATION | 409 | Operation is not permitted in the current state |
| INTERNAL_SERVER_ERROR | 500 | Unexpected server error |

## 9.1 Example Error Response

```json
{
  "success": false,
  "error": {
    "code": "INVALID_CONTENT_TYPE",
    "message": "The requested learning content type is not supported."
  }
}
```

---

# 10. Testing Plan

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC-01 | Admin creates a module | Module created |
| TC-02 | Instructor creates a module | Module created |
| TC-03 | Unauthorized user creates a module | 403 response |
| TC-04 | Create module without title | Validation error |
| TC-05 | Create module for another organization's course | Request rejected |
| TC-06 | Create lesson inside a valid module | Lesson created |
| TC-07 | Create lesson with invalid module ID | 404 response |
| TC-08 | Add text learning content | Content saved |
| TC-09 | Add video content with valid URL | Content saved |
| TC-10 | Upload a supported PDF | File uploaded and metadata saved |
| TC-11 | Upload an unsupported file type | Upload rejected |
| TC-12 | Add an external resource link | Content saved |
| TC-13 | Reorder modules | Module order updated |
| TC-14 | Reorder lessons | Lesson order updated |
| TC-15 | Request course structure summary | Correct module and lesson counts returned |
| TC-16 | Access another organization's learning content | Access denied |
| TC-17 | Delete a lesson with historical progress | Deletion prevented or handled according to retention policy |
| TC-18 | Remove the last module or lesson from a published course | Operation prevented or an approved unpublishing workflow initiated |

## 10.1 Additional Testing

- API validation testing.
- Database constraint testing.
- Tenant isolation testing.
- Authorization testing.
- File upload security testing.
- File size and MIME type validation.
- Content ordering testing.
- Concurrent ordering updates.
- M05 and M06 integration testing.
- M08 historical data preservation testing.

---

# 11. Definition of Done

M06 is considered implementation-complete when:

- [ ] Module creation works.
- [ ] Module listing works.
- [ ] Module detail retrieval works.
- [ ] Module editing works.
- [ ] Module deletion follows retention policies.
- [ ] Module ordering works.
- [ ] Lesson creation works.
- [ ] Lesson listing works.
- [ ] Lesson editing works.
- [ ] Lesson deletion follows retention policies.
- [ ] Lesson ordering works.
- [ ] Text learning content can be added.
- [ ] Video content can be added.
- [ ] PDF and document uploads work.
- [ ] External learning links can be added.
- [ ] File validation and secure storage are implemented.
- [ ] Organization-level isolation is enforced.
- [ ] Course structure summary is available to M05.
- [ ] Published course content restrictions are enforced.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] API documentation is available.
- [ ] Team review and approval are completed.

---

# 12. Pending Decisions

The following items require confirmation before implementation.

| No. | Decision | Current Proposal | Status |
|---|---|---|---|
| 1 | Supported content types | Text, Video, PDF/Documents, External Links | Pending |
| 2 | File storage provider | Object storage provider to be selected | Pending |
| 3 | Maximum upload size | To be defined | Pending |
| 4 | Video handling | Uploaded videos and external video links | Pending |
| 5 | Lesson availability | Draft and Published states | Pending |
| 6 | Module and lesson deletion | Restrict deletion when historical records depend on them | Pending |
| 7 | Published course content changes | Prevent removal of the last required module or lesson | Pending |
| 8 | Instructor access | Own and assigned courses, subject to final policy | Pending |
| 9 | Content upload security | MIME validation, file size limits, and secure storage | Pending |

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

*TETRAVATE LMS – M06 Learning Content Management LLD*

*Version 1.0 – Draft pending team review and approval.*
