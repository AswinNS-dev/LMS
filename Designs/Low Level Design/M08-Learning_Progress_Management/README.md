# M08 — Learning Progress Management
## Low-Level Design (LLD)

| Document Detail | Description |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M08 |
| Module Name | Learning Progress Management |
| Document Type | Low-Level Design (LLD) |
| Version | 1.0 |
| Status | Draft |
| Prepared For | TETRAVATE LMS |

---

# Table of Contents

1. [Overview](#1-overview)
2. [Objectives](#2-objectives)
3. [Scope and Responsibilities](#3-scope-and-responsibilities)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Component Design](#6-component-design)
7. [Database Design](#7-database-design)
8. [API Design](#8-api-design)
9. [Core Workflows](#9-core-workflows)
10. [Organization and Tenant Isolation](#10-organization-and-tenant-isolation)
11. [Business Rules](#11-business-rules)
12. [Validation and Error Handling](#12-validation-and-error-handling)
13. [Testing Strategy](#13-testing-strategy)
14. [Definition of Done](#14-definition-of-done)
15. [Pending Decisions](#15-pending-decisions)

---

# 1. Overview

The Learning Progress Management module is responsible for monitoring and maintaining learner progress throughout a course.

It records lesson-level activity, tracks content completion, calculates overall course progress, and provides progress information to learners, instructors, and administrators.

The module helps learners understand how much of a course they have completed and enables instructors and administrators to monitor learning activity.

### Example

A learner enrolls in a course containing:

- 5 video lessons
- 3 reading materials
- 2 quizzes

As the learner completes each lesson, the system records the activity and updates the overall course progress.

Example progress:

| Learning Activity | Status |
|---|---|
| Introduction | Completed |
| HTML Basics | Completed |
| CSS Basics | In Progress |
| JavaScript Introduction | Not Started |
| Final Lesson | Not Started |

The system calculates and displays the learner's progress based on the applicable course completion rules.

---

# 2. Objectives

The main objectives of this module are:

1. Track learner progress at lesson and course levels.
2. Record lesson start and completion activities.
3. Calculate overall course completion percentage.
4. Maintain the learning status of individual content items.
5. Provide progress dashboards for learners.
6. Allow instructors and administrators to monitor learner progress.
7. Maintain a history of learning activities.
8. Support progress updates from different content types.
9. Provide reliable progress data for reports and analytics.
10. Ensure progress information is isolated between organizations.

---

# 3. Scope and Responsibilities

## 3.1 In Scope

| Feature | Description |
|---|---|
| Lesson Progress Tracking | Track the progress of individual lessons. |
| Course Progress Tracking | Calculate overall course completion percentage. |
| Learning Status | Maintain Not Started, In Progress, and Completed statuses. |
| Activity Recording | Record learner interactions with learning content. |
| Completion Tracking | Record when a learner completes a lesson or content item. |
| Progress Dashboard | Display learner progress across enrolled courses. |
| Instructor Monitoring | Allow authorized instructors to view learner progress. |
| Progress History | Maintain historical records of progress changes. |
| Progress Synchronization | Update progress when learning activities are completed. |
| Reporting Support | Provide progress data for reporting and analytics. |

## 3.2 Out of Scope

| Feature | Responsible Module |
|---|---|
| Course Creation and Configuration | M05 — Course Management |
| Lesson and Content Creation | M06 — Learning Content Management |
| Learner Enrollment | M07 — Enrollment Management |
| Quiz Creation | M09 — Assessment Management |
| Automated Evaluation and Grading | M10 — Evaluation & Grading |
| AI-Based Learning Recommendations | M12 — Personalized Learning & AI Assistant |
| User Authentication | M03 — Authentication & Authorization |
| User Profile Management | M04 — User Management |

## 3.3 Module Responsibilities

M08 owns the learner's learning progress records.

It receives course and content information from M05 and M06, and enrollment information from M07.

It does not create courses, create lessons, or enroll learners.

---

# 4. Technology Stack

The following technologies are proposed for implementation.

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Learner and instructor progress dashboards |
| Backend | Node.js + Express.js | Progress management APIs |
| Database | PostgreSQL | Store progress and activity records |
| ORM | Prisma ORM | Database operations |
| Validation | Zod / Joi | Validate incoming requests |
| Authentication | JWT | Identify authenticated users |
| Authorization | Role-Based Access Control | Restrict progress access |
| Background Jobs | BullMQ / Redis | Process asynchronous progress updates if required |
| Logging | Winston / Pino | Application logging |
| API Documentation | Swagger / OpenAPI | Document progress APIs |

---

# 5. System Architecture

The module follows a layered architecture.

### 5.1 Architecture Diagram

```mermaid
flowchart TD
    A[Learner / Instructor / Admin] --> B[React Frontend]
    B --> C[API Gateway / Backend Routes]
    C --> D[Authentication & Authorization]
    D --> E[Progress Controller]
    E --> F[Progress Service]
    F --> G[Progress Repository]
    G --> H[(PostgreSQL Database)]

    F --> I[Course & Content Service]
    F --> J[Enrollment Service]
    F --> K[Activity Tracking Service]

    K --> L[Progress Calculation]
    L --> G

    F --> M[Reporting / Analytics Integration]
```

### 5.2 Architecture Explanation

1. The learner accesses a course through the frontend.
2. The frontend retrieves the learner's existing progress.
3. When the learner starts or completes a lesson, the frontend sends an activity request.
4. The backend validates the learner's enrollment and content access.
5. The Progress Service records the activity.
6. The Progress Calculation Service updates the lesson and course progress.
7. Updated progress is stored in PostgreSQL.
8. The frontend displays the latest progress information.

---

# 6. Component Design

## 6.1 Main Components

| Component | Responsibility |
|---|---|
| Progress Controller | Handles incoming progress API requests. |
| Progress Service | Implements progress management business logic. |
| Progress Repository | Handles database operations. |
| Activity Tracking Service | Records learner interactions. |
| Lesson Progress Service | Manages individual lesson progress. |
| Course Progress Service | Calculates overall course progress. |
| Progress Calculation Service | Applies completion rules and calculates percentages. |
| Progress History Service | Maintains progress change history. |
| Progress Authorization Service | Verifies access permissions. |

## 6.2 Component Diagram

```mermaid
flowchart TD
    A[Progress Controller] --> B[Progress Service]

    B --> C[Activity Tracking Service]
    B --> D[Lesson Progress Service]
    B --> E[Course Progress Service]
    B --> F[Progress History Service]
    B --> G[Progress Authorization Service]

    C --> H[Progress Repository]
    D --> H
    E --> I[Progress Calculation Service]
    I --> H
    F --> H

    H --> J[(PostgreSQL)]
```

## 6.3 Suggested Backend Folder Structure

```text
src/
│
├── modules/
│   │
│   └── learning-progress/
│       │
│       ├── controllers/
│       │   └── progress.controller.js
│       │
│       ├── services/
│       │   ├── progress.service.js
│       │   ├── lesson-progress.service.js
│       │   ├── course-progress.service.js
│       │   ├── activity-tracking.service.js
│       │   ├── progress-calculation.service.js
│       │   └── progress-history.service.js
│       │
│       ├── repositories/
│       │   └── progress.repository.js
│       │
│       ├── routes/
│       │   └── progress.routes.js
│       │
│       ├── validators/
│       │   └── progress.validator.js
│       │
│       ├── middlewares/
│       │   └── progress-access.middleware.js
│       │
│       ├── constants/
│       │   └── progress.constants.js
│       │
│       └── tests/
│           ├── progress.service.test.js
│           └── progress.controller.test.js
│
├── config/
├── middlewares/
├── utils/
└── app.js
```

---

# 7. Database Design

PostgreSQL will be used to store learner progress, lesson-level completion, activity records, and progress history.

## 7.1 Database Tables

### Table 1: course_progress

Stores the overall progress of a learner in a particular course.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique progress ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| enrollment_id | UUID | Foreign Key / Unique | Associated enrollment |
| course_id | UUID | Foreign Key / Indexed | Course identifier |
| progress_percentage | DECIMAL(5,2) | Default 0 | Overall completion percentage |
| completed_items | INTEGER | Default 0 | Number of completed required items |
| total_items | INTEGER | Default 0 | Total required items |
| status | VARCHAR(30) | Not Null | Not Started / In Progress / Completed |
| started_at | TIMESTAMP | Nullable | First learning activity |
| last_activity_at | TIMESTAMP | Nullable | Most recent activity |
| completed_at | TIMESTAMP | Nullable | Course completion timestamp |
| created_at | TIMESTAMP | Not Null | Record creation time |
| updated_at | TIMESTAMP | Not Null | Last update time |

### Table 2: lesson_progress

Stores the progress of individual lessons or learning content items.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique lesson progress ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| course_progress_id | UUID | Foreign Key | Associated course progress |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| course_id | UUID | Foreign Key | Course identifier |
| content_id | UUID | Foreign Key / Indexed | Content identifier from M06 |
| status | VARCHAR(30) | Not Null | Not Started / In Progress / Completed |
| completion_percentage | DECIMAL(5,2) | Default 0 | Content completion percentage |
| time_spent_seconds | INTEGER | Default 0 | Time spent on content |
| started_at | TIMESTAMP | Nullable | Content start time |
| last_accessed_at | TIMESTAMP | Nullable | Last access time |
| completed_at | TIMESTAMP | Nullable | Completion timestamp |
| created_at | TIMESTAMP | Not Null | Record creation time |
| updated_at | TIMESTAMP | Not Null | Last update time |

### Table 3: learning_activities

Stores individual learner interactions with learning content.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique activity ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| course_id | UUID | Foreign Key | Course identifier |
| content_id | UUID | Foreign Key | Content identifier |
| activity_type | VARCHAR(50) | Not Null | Started / Viewed / Completed / Progress Updated |
| activity_data | JSONB | Nullable | Additional activity details |
| idempotency_key | VARCHAR(150) | Unique / Nullable | Prevent duplicate event processing |
| occurred_at | TIMESTAMP | Not Null | Activity occurrence time |
| created_at | TIMESTAMP | Not Null | Record creation time |

### Table 4: progress_history

Stores historical changes to learner progress.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique history ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| course_progress_id | UUID | Foreign Key | Associated course progress |
| content_id | UUID | Nullable | Related content identifier |
| previous_status | VARCHAR(30) | Nullable | Previous status |
| new_status | VARCHAR(30) | Not Null | Updated status |
| previous_percentage | DECIMAL(5,2) | Nullable | Previous progress |
| new_percentage | DECIMAL(5,2) | Nullable | Updated progress |
| change_reason | VARCHAR(100) | Nullable | Reason for progress change |
| changed_at | TIMESTAMP | Not Null | Change timestamp |

## 7.2 Entity Relationship Diagram

```mermaid
erDiagram
    COURSE_PROGRESS ||--o{ LESSON_PROGRESS : contains
    COURSE_PROGRESS ||--o{ PROGRESS_HISTORY : records
    LESSON_PROGRESS ||--o{ LEARNING_ACTIVITIES : generates

    COURSE_PROGRESS {
        uuid id PK
        uuid organization_id FK
        uuid learner_id FK
        uuid enrollment_id FK
        uuid course_id FK
        decimal progress_percentage
        int completed_items
        int total_items
        varchar status
        timestamp completed_at
    }

    LESSON_PROGRESS {
        uuid id PK
        uuid course_progress_id FK
        uuid learner_id FK
        uuid content_id FK
        varchar status
        decimal completion_percentage
        int time_spent_seconds
        timestamp completed_at
    }

    LEARNING_ACTIVITIES {
        uuid id PK
        uuid learner_id FK
        uuid course_id FK
        uuid content_id FK
        varchar activity_type
        jsonb activity_data
        varchar idempotency_key
        timestamp occurred_at
    }

    PROGRESS_HISTORY {
        uuid id PK
        uuid course_progress_id FK
        uuid learner_id FK
        uuid content_id
        varchar previous_status
        varchar new_status
        decimal previous_percentage
        decimal new_percentage
        timestamp changed_at
    }
```

## 7.3 Relationships

| Relationship | Description |
|---|---|
| Course Progress → Lesson Progress | One course progress record can contain multiple lesson progress records. |
| Course Progress → Progress History | One course progress record can have multiple history records. |
| Lesson Progress → Learning Activities | A lesson can generate multiple learning activity records. |
| Enrollment → Course Progress | An enrollment can have one corresponding course progress record. |
| Course → Course Progress | A course can have progress records for multiple learners. |

## 7.4 Database Constraints and Indexes

Recommended constraints:

- One course progress record per enrollment.
- One lesson progress record per course progress and content item.
- Unique idempotency key for processed activity events, within the applicable organization scope.
- Progress percentage must remain between 0 and 100.
- Time spent must not be negative.
- Completed records must have a completion timestamp.
- Organization ID must be included in tenant-scoped queries.

Recommended indexes:

```sql
CREATE INDEX idx_course_progress_learner
ON course_progress(organization_id, learner_id);

CREATE INDEX idx_course_progress_course
ON course_progress(organization_id, course_id);

CREATE UNIQUE INDEX uq_course_progress_enrollment
ON course_progress(enrollment_id);

CREATE UNIQUE INDEX uq_lesson_progress_content
ON lesson_progress(course_progress_id, content_id);

CREATE INDEX idx_learning_activities_learner
ON learning_activities(organization_id, learner_id, occurred_at);

CREATE INDEX idx_progress_history_course
ON progress_history(course_progress_id, changed_at);
```

---

# 8. API Design

All APIs should be protected through authentication and authorization middleware.

Base URL:

```text
/api/v1/progress
```

## 8.1 Learner APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/my-courses` | Retrieve progress across enrolled courses |
| GET | `/courses/:courseId` | Retrieve progress for a specific course |
| GET | `/courses/:courseId/lessons` | Retrieve lesson-level progress |
| POST | `/courses/:courseId/activities` | Record a learning activity |
| PATCH | `/courses/:courseId/lessons/:contentId` | Update lesson progress |
| GET | `/courses/:courseId/history` | Retrieve progress history |

## 8.2 Instructor APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/instructor/courses/:courseId/learners` | View progress of learners in a course |
| GET | `/instructor/courses/:courseId/learners/:learnerId` | View an individual learner's progress |

## 8.3 Admin APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/courses/:courseId/progress` | Retrieve course-wide progress |
| GET | `/admin/learners/:learnerId/progress` | Retrieve learner progress |
| GET | `/admin/reports/summary` | Retrieve overall progress statistics |

## 8.4 API Request and Response Examples

### A. Record Learning Activity

**Endpoint**

```http
POST /api/v1/progress/courses/{courseId}/activities
```

**Request Body**

```json
{
  "contentId": "content-uuid",
  "activityType": "PROGRESS_UPDATED",
  "activityData": {
    "completionPercentage": 60,
    "timeSpentSeconds": 300
  },
  "idempotencyKey": "activity-unique-key"
}
```

**Response**

```json
{
  "success": true,
  "message": "Learning activity recorded successfully",
  "data": {
    "contentId": "content-uuid",
    "status": "IN_PROGRESS",
    "completionPercentage": 60
  }
}
```

### B. Retrieve Course Progress

**Endpoint**

```http
GET /api/v1/progress/courses/{courseId}
```

**Response**

```json
{
  "success": true,
  "data": {
    "courseId": "course-uuid",
    "progressPercentage": 60,
    "completedItems": 6,
    "totalItems": 10,
    "status": "IN_PROGRESS",
    "lastActivityAt": "2026-11-09T10:30:00Z"
  }
}
```

### C. Retrieve Lesson Progress

**Endpoint**

```http
GET /api/v1/progress/courses/{courseId}/lessons
```

**Response**

```json
{
  "success": true,
  "data": [
    {
      "contentId": "content-1",
      "status": "COMPLETED",
      "completionPercentage": 100
    },
    {
      "contentId": "content-2",
      "status": "IN_PROGRESS",
      "completionPercentage": 60
    },
    {
      "contentId": "content-3",
      "status": "NOT_STARTED",
      "completionPercentage": 0
    }
  ]
}
```

---

# 9. Core Workflows

## 9.1 Learner Starts a Lesson

1. Learner opens an enrolled course.
2. Frontend requests the learner's progress for that course.
3. Backend verifies the learner's enrollment through M07.
4. System checks whether a lesson progress record already exists.
5. If no record exists, the system creates one with `NOT_STARTED` or `IN_PROGRESS`, according to the configured start-event rule.
6. The first activity timestamp is recorded.
7. Course progress is recalculated when required.
8. Updated progress is returned to the frontend.

## 9.2 Learner Completes a Lesson

1. Learner completes the required learning activity.
2. Frontend sends a completion event to the backend.
3. Backend validates the learner, enrollment, and content.
4. Activity Tracking Service records the event.
5. Lesson Progress Service updates the lesson status to `COMPLETED`.
6. Completion percentage is set to 100%.
7. Progress History Service records the status change.
8. Course Progress Service recalculates the overall course progress.
9. Updated progress is returned to the frontend.

## 9.3 Course Progress Calculation

The system calculates progress based on the required, trackable course content items.

**Formula:**

```text
Course Progress (%) =
(Completed Required Items / Total Required Items) × 100
```

Example:

| Content Item | Status |
|---|---|
| Lesson 1 | Completed |
| Lesson 2 | Completed |
| Lesson 3 | In Progress |
| Lesson 4 | Not Started |
| Lesson 5 | Not Started |

Completed required items = 2

Total required items = 5

Course Progress = (2 / 5) × 100 = 40%

The system stores the calculated percentage in `course_progress`.

Content that is optional or excluded from completion requirements must not be counted in the denominator.

## 9.4 Progress Status Calculation

| Condition | Status |
|---|---|
| No learning activity recorded | NOT_STARTED |
| At least one activity recorded, but required items remain incomplete | IN_PROGRESS |
| All required items completed | COMPLETED |

A course with no required trackable items must follow a separately configured completion rule rather than automatically being treated as 100% complete.

---

# 10. Organization and Tenant Isolation

TETRAVATE supports multiple organizations.

Progress records must be isolated at the organization level.

### Implementation Rules

1. Every progress record must contain an `organization_id`.
2. Organization context must be obtained from the authenticated session or trusted authorization context.
3. The backend must not trust an organization ID supplied directly by the client.
4. Every progress query must be scoped to the authenticated organization.
5. Learners can access only their own progress.
6. Instructors can access progress only for learners in their authorized courses.
7. Organization administrators can access progress only within their organization.
8. Cross-organization progress access must be rejected.

---

# 11. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only enrolled learners can record progress for a course. |
| BR-02 | A learner can view their own progress. |
| BR-03 | A lesson's completion percentage cannot exceed 100%. |
| BR-04 | A completed lesson must have a completion timestamp. |
| BR-05 | Course progress must be calculated from required trackable content items. |
| BR-06 | Optional content must not affect required course completion percentage. |
| BR-07 | Duplicate activity events must not create duplicate progress updates. |
| BR-08 | Progress history must be maintained for significant status changes. |
| BR-09 | Learners must not directly modify another learner's progress. |
| BR-10 | Course progress must be recalculated when relevant content completion changes. |
| BR-11 | Organization-level isolation must be enforced for all progress operations. |
| BR-12 | Reopening or resetting completed progress must follow an authorized business process. |
| BR-13 | Progress records must not be deleted simply because a learner loses access to a course. |
| BR-14 | Content changes must not silently invalidate historical progress records. |

---

# 12. Validation and Error Handling

## 12.1 Input Validation

| Field | Validation |
|---|---|
| courseId | Must be a valid course identifier |
| contentId | Must exist and belong to the specified course |
| activityType | Must be an allowed activity type |
| completionPercentage | Must be between 0 and 100 |
| timeSpentSeconds | Must be a non-negative integer |
| idempotencyKey | Must satisfy the configured length and format |
| learnerId | Must match the authenticated learner or an authorized administrative request |

## 12.2 Error Responses

| HTTP Status | Error | Description |
|---|---|---|
| 400 | BAD_REQUEST | Invalid request data |
| 401 | UNAUTHORIZED | User is not authenticated |
| 403 | FORBIDDEN | User does not have permission |
| 404 | COURSE_NOT_FOUND | Course does not exist or is inaccessible |
| 404 | CONTENT_NOT_FOUND | Content does not exist or does not belong to the course |
| 409 | DUPLICATE_ACTIVITY | Duplicate activity or conflicting update |
| 422 | INVALID_PROGRESS | Progress data violates business rules |
| 500 | INTERNAL_SERVER_ERROR | Unexpected server error |

## 12.3 Reliability Considerations

- Use database transactions when updating lesson progress, course progress, and progress history together.
- Use idempotency keys to prevent duplicate processing of retried activity requests.
- Recalculate progress from authoritative lesson records rather than incrementing percentages blindly.
- Use background jobs for high-volume analytics or non-critical aggregation.
- Preserve activity timestamps and distinguish event occurrence time from server processing time.
- Ensure concurrent activity updates do not overwrite newer progress with older data.

---

# 13. Testing Strategy

## 13.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Create initial lesson progress | Progress record created successfully |
| Update lesson progress | Correct progress percentage stored |
| Complete a lesson | Status becomes COMPLETED |
| Calculate course progress | Correct percentage returned |
| Record duplicate activity | Duplicate processing prevented |
| Retrieve learner progress | Correct learner data returned |
| Access another learner's progress | Access denied |

## 13.2 Integration Testing

- Verify progress API integration with M07 enrollment.
- Verify course and content validation using M05 and M06.
- Verify lesson completion updates course progress.
- Verify database transaction behavior.
- Verify progress history generation.
- Verify organization-level data isolation.

## 13.3 Performance Testing

- Test progress retrieval for learners with many courses.
- Test simultaneous lesson completion requests.
- Test large-scale activity recording.
- Test course progress recalculation under concurrent updates.
- Test instructor dashboards for courses with many learners.

## 13.4 Security Testing

- Verify learners cannot update other learners' progress.
- Verify instructors cannot access unauthorized courses.
- Verify cross-organization data access is blocked.
- Verify manipulated completion percentages are rejected or normalized according to the tracking policy.
- Verify replayed activity requests do not create duplicate records.

---

# 14. Definition of Done

The M08 module will be considered complete when:

- [ ] Progress database tables and relationships are implemented.
- [ ] Course-level progress tracking is implemented.
- [ ] Lesson-level progress tracking is implemented.
- [ ] Learning activity recording is implemented.
- [ ] Progress calculation logic is implemented.
- [ ] Progress history is maintained.
- [ ] Learner progress APIs are implemented.
- [ ] Instructor progress APIs are implemented.
- [ ] Admin progress APIs are implemented.
- [ ] Enrollment validation is integrated with M07.
- [ ] Content validation is integrated with M06.
- [ ] Role-based access control is implemented.
- [ ] Organization-level isolation is implemented.
- [ ] Unit and integration tests pass.
- [ ] API documentation is completed.
- [ ] Error handling and logging are implemented.
- [ ] Performance and security testing are completed.

---

# 15. Pending Decisions

The following decisions should be finalized before implementation.

| No. | Decision | Description |
|---|---|---|
| 1 | Completion Criteria | Decide whether lesson completion is manual, automatic, or content-type dependent. |
| 2 | Video Tracking | Decide whether video progress is tracked by watch percentage or completion event. |
| 3 | Reading Tracking | Decide how reading materials are marked as completed. |
| 4 | Optional Content | Define whether optional lessons contribute to course completion. |
| 5 | Time Tracking | Decide whether time spent is measured using active engagement or elapsed session time. |
| 6 | Progress Reset | Define who can reset learner progress and under what conditions. |
| 7 | Content Updates | Define how progress is handled when course content changes after learners have started. |
| 8 | Assessment Integration | Decide how assessment completion events from M09 and M10 affect course progress. |
| 9 | Offline Learning | Decide whether offline activity synchronization is required. |
| 10 | Completion Certificate | Define whether course completion triggers a certificate workflow in another module. |

---

# Module Dependency Summary

| Module | Dependency | Interaction |
|---|---|---|
| M03 — Authentication & Authorization | Required | Identifies and authorizes the user |
| M05 — Course Management | Required | Supplies course structure and completion configuration |
| M06 — Learning Content Management | Required | Supplies lesson and content information |
| M07 — Enrollment Management | Required | Verifies learner enrollment |
| M09 — Assessment Management | Integration | Supplies assessment activity and completion events |
| M10 — Evaluation & Grading | Integration | Supplies assessment outcome events where required |
| M11 — AI Management | Optional | May consume progress data for AI processing |
| M12 — Personalized Learning & AI Assistant | Integration | Uses progress information for personalized learning recommendations |

---

**End of Document — M08 Learning Progress Management LLD**
