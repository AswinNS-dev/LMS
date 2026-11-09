# M09 — Assessment Management
## Low-Level Design (LLD)

| Document Detail | Description |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M09 |
| Module Name | Assessment Management |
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

The Assessment Management module is responsible for creating, configuring, publishing, and managing assessments within the TETRAVATE LMS.

It allows instructors and administrators to create assessments such as:

- Multiple-choice questions (MCQ)
- Multiple-select questions
- True or False questions
- Short-answer questions
- Long-answer questions
- Fill-in-the-blanks
- Matching questions

The module manages assessment structure, question banks, assessment instructions, marks, time limits, attempt configurations, and assessment availability.

It also manages learner assessment attempts and submits responses for evaluation.

Automated grading and detailed evaluation logic are handled by M10 — Evaluation & Grading.

### Example

An instructor creates a course assessment called "JavaScript Fundamentals Test".

Assessment configuration:

| Configuration | Value |
|---|---|
| Assessment Name | JavaScript Fundamentals Test |
| Course | JavaScript Development |
| Total Questions | 20 |
| Total Marks | 40 |
| Duration | 30 Minutes |
| Passing Marks | 24 |
| Maximum Attempts | 2 |
| Assessment Type | Quiz |
| Availability | Published |

Learners enrolled in the course can access the assessment according to its availability and attempt rules.

---

# 2. Objectives

The main objectives of this module are:

1. Create and manage assessments.
2. Support multiple question types.
3. Maintain a reusable question bank.
4. Configure assessment duration and availability.
5. Configure marks and passing criteria.
6. Support random question selection and shuffling.
7. Manage learner assessment attempts.
8. Store learner responses and submissions.
9. Prevent unauthorized assessment access.
10. Integrate with M10 for evaluation and grading.
11. Integrate with M08 for assessment-related learning progress.
12. Maintain assessment history and audit records.

---

# 3. Scope and Responsibilities

## 3.1 In Scope

| Feature | Description |
|---|---|
| Assessment Creation | Create new assessments for courses. |
| Assessment Configuration | Configure duration, marks, attempts, and availability. |
| Question Management | Create and manage assessment questions. |
| Question Bank | Maintain reusable questions. |
| Question Types | Support different question formats. |
| Question Organization | Organize questions into sections or categories. |
| Question Randomization | Shuffle questions and answer options where applicable. |
| Assessment Publishing | Publish and make assessments available to learners. |
| Assessment Scheduling | Configure start and end dates. |
| Attempt Management | Create and manage learner attempts. |
| Response Management | Save learner responses during an attempt. |
| Submission Management | Submit assessment attempts for evaluation. |
| Assessment Reporting | Provide assessment and attempt information. |

## 3.2 Out of Scope

| Feature | Responsible Module |
|---|---|
| Course Creation | M05 — Course Management |
| Learning Content Creation | M06 — Learning Content Management |
| Learner Enrollment | M07 — Enrollment Management |
| Learning Progress Tracking | M08 — Learning Progress Management |
| Automated Evaluation | M10 — Evaluation & Grading |
| AI Question Generation | M11 — AI Management |
| AI-Based Assessment Recommendations | M12 — Personalized Learning & AI Assistant |
| Authentication | M03 — Authentication & Authorization |
| User Management | M04 — User Management |

## 3.3 Module Responsibilities

M09 owns:

- Assessment definitions and configurations.
- Question bank and question data.
- Assessment-question relationships.
- Assessment availability and publishing.
- Learner assessment attempts.
- Learner responses and submission records.

M10 owns:

- Answer evaluation.
- Automatic grading.
- Manual grading.
- Score calculation.
- Feedback generation.
- Final grading decisions.

M09 submits assessment attempts to M10 for evaluation.

---

# 4. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Assessment creation and learner interface |
| Backend | Node.js + Express.js | Assessment APIs and business logic |
| Database | PostgreSQL | Store assessments, questions, and attempts |
| ORM | Prisma ORM | Database operations |
| Validation | Zod / Joi | Validate assessment requests |
| Authentication | JWT | Identify authenticated users |
| Authorization | Role-Based Access Control | Control assessment permissions |
| Cache | Redis | Store temporary assessment session data if required |
| Background Jobs | BullMQ / Redis | Process asynchronous submission events |
| Logging | Winston / Pino | Application logging |
| API Documentation | Swagger / OpenAPI | Document assessment APIs |

---

# 5. System Architecture

## 5.1 Architecture Diagram

```mermaid
flowchart TD
    A[Instructor / Learner / Admin] --> B[React Frontend]
    B --> C[API Gateway / Backend Routes]
    C --> D[Authentication and Authorization]
    D --> E[Assessment Controller]

    E --> F[Assessment Service]
    F --> G[Assessment Repository]
    G --> H[(PostgreSQL Database)]

    F --> I[Question Management Service]
    F --> J[Question Bank Service]
    F --> K[Attempt Management Service]
    F --> L[Response Management Service]
    F --> M[Publishing Service]

    K --> N[Submission Service]
    N --> O[M10 Evaluation and Grading]

    N --> P[M08 Progress Integration]
```

## 5.2 Architecture Explanation

1. Instructor accesses the assessment management interface.
2. Instructor creates an assessment and configures its properties.
3. Questions are created or selected from the question bank.
4. The Assessment Service validates the assessment configuration.
5. Assessment data is stored in PostgreSQL.
6. Instructor publishes the assessment.
7. Enrolled learners access the published assessment.
8. The Attempt Management Service creates an attempt.
9. Learner responses are saved during the attempt.
10. Learner submits the assessment.
11. Submission is sent to M10 for evaluation.
12. Assessment completion information is communicated to M08.

---

# 6. Component Design

## 6.1 Main Components

| Component | Responsibility |
|---|---|
| Assessment Controller | Handles assessment-related API requests. |
| Assessment Service | Implements assessment business logic. |
| Assessment Repository | Handles assessment database operations. |
| Question Management Service | Creates and manages questions. |
| Question Bank Service | Manages reusable questions. |
| Assessment Configuration Service | Manages duration, marks, attempts, and settings. |
| Publishing Service | Handles publishing and scheduling. |
| Attempt Management Service | Creates and manages learner attempts. |
| Response Management Service | Saves and retrieves learner responses. |
| Submission Service | Handles assessment submission. |
| Assessment Authorization Service | Validates user permissions and access. |
| Integration Service | Communicates with M08 and M10. |

## 6.2 Component Diagram

```mermaid
flowchart TD
    A[Assessment Controller] --> B[Assessment Service]

    B --> C[Question Management Service]
    B --> D[Question Bank Service]
    B --> E[Assessment Configuration Service]
    B --> F[Publishing Service]
    B --> G[Attempt Management Service]
    B --> H[Assessment Authorization Service]

    G --> I[Response Management Service]
    I --> J[Submission Service]

    J --> K[M10 Evaluation and Grading]
    J --> L[M08 Progress Integration]

    C --> M[Assessment Repository]
    D --> M
    E --> M
    F --> M
    G --> M
    I --> M
    J --> M

    M --> N[(PostgreSQL)]
```

## 6.3 Suggested Backend Folder Structure

```text
src/
│
├── modules/
│   │
│   └── assessment/
│       │
│       ├── controllers/
│       │   ├── assessment.controller.js
│       │   ├── question.controller.js
│       │   ├── attempt.controller.js
│       │   └── submission.controller.js
│       │
│       ├── services/
│       │   ├── assessment.service.js
│       │   ├── question.service.js
│       │   ├── question-bank.service.js
│       │   ├── assessment-config.service.js
│       │   ├── publishing.service.js
│       │   ├── attempt.service.js
│       │   ├── response.service.js
│       │   ├── submission.service.js
│       │   └── assessment-integration.service.js
│       │
│       ├── repositories/
│       │   └── assessment.repository.js
│       │
│       ├── routes/
│       │   ├── assessment.routes.js
│       │   ├── question.routes.js
│       │   └── attempt.routes.js
│       │
│       ├── validators/
│       │   ├── assessment.validator.js
│       │   ├── question.validator.js
│       │   └── attempt.validator.js
│       │
│       ├── middlewares/
│       │   └── assessment-access.middleware.js
│       │
│       ├── constants/
│       │   └── assessment.constants.js
│       │
│       └── tests/
│           ├── assessment.service.test.js
│           ├── question.service.test.js
│           └── attempt.service.test.js
│
├── config/
├── middlewares/
├── utils/
└── app.js
```

---

# 7. Database Design

PostgreSQL will be used to store assessment configurations, questions, question options, assessment-question mappings, learner attempts, and learner responses.

## 7.1 Database Tables

### Table 1: assessments

Stores the main assessment information.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique assessment ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| course_id | UUID | Foreign Key / Indexed | Associated course |
| created_by | UUID | Foreign Key | Instructor or administrator |
| title | VARCHAR(255) | Not Null | Assessment title |
| description | TEXT | Nullable | Assessment description |
| assessment_type | VARCHAR(50) | Not Null | Quiz / Test / Exam |
| total_marks | DECIMAL(8,2) | Not Null | Maximum assessment marks |
| passing_marks | DECIMAL(8,2) | Nullable | Minimum passing marks |
| duration_minutes | INTEGER | Nullable | Assessment duration |
| max_attempts | INTEGER | Not Null | Maximum permitted attempts |
| shuffle_questions | BOOLEAN | Default False | Shuffle question order |
| shuffle_options | BOOLEAN | Default False | Shuffle answer options |
| status | VARCHAR(30) | Not Null | Draft / Published / Archived |
| available_from | TIMESTAMP | Nullable | Assessment start time |
| available_until | TIMESTAMP | Nullable | Assessment end time |
| created_at | TIMESTAMP | Not Null | Creation timestamp |
| updated_at | TIMESTAMP | Not Null | Last update timestamp |

### Table 2: questions

Stores individual assessment questions.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique question ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| created_by | UUID | Foreign Key | Question creator |
| question_text | TEXT | Not Null | Question content |
| question_type | VARCHAR(50) | Not Null | MCQ / Multiple Select / True False / Short Answer / Long Answer / Fill Blank / Matching |
| difficulty_level | VARCHAR(30) | Nullable | Easy / Medium / Hard |
| default_marks | DECIMAL(8,2) | Not Null | Default question marks |
| explanation | TEXT | Nullable | Explanation for the question |
| is_active | BOOLEAN | Default True | Question availability |
| created_at | TIMESTAMP | Not Null | Creation timestamp |
| updated_at | TIMESTAMP | Not Null | Last update timestamp |

### Table 3: question_options

Stores answer options for questions that require predefined choices.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique option ID |
| question_id | UUID | Foreign Key | Associated question |
| option_text | TEXT | Not Null | Option content |
| option_order | INTEGER | Not Null | Display order |
| is_correct | BOOLEAN | Default False | Correct answer indicator |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

Correct-answer data must never be exposed through learner-facing assessment APIs before submission.

### Table 4: assessment_questions

Maps questions to assessments.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Mapping ID |
| assessment_id | UUID | Foreign Key | Assessment identifier |
| question_id | UUID | Foreign Key | Question identifier |
| question_order | INTEGER | Not Null | Question position |
| marks | DECIMAL(8,2) | Not Null | Marks assigned in this assessment |
| is_required | BOOLEAN | Default True | Whether question is mandatory |

### Table 5: assessment_attempts

Stores learner assessment attempts.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique attempt ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| assessment_id | UUID | Foreign Key | Assessment identifier |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| attempt_number | INTEGER | Not Null | Attempt sequence |
| status | VARCHAR(30) | Not Null | In Progress / Submitted / Expired |
| started_at | TIMESTAMP | Not Null | Attempt start time |
| submitted_at | TIMESTAMP | Nullable | Submission time |
| expires_at | TIMESTAMP | Nullable | Attempt expiry time |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

### Table 6: assessment_responses

Stores learner responses for individual questions.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique response ID |
| attempt_id | UUID | Foreign Key | Associated attempt |
| question_id | UUID | Foreign Key | Question identifier |
| selected_option_ids | JSONB | Nullable | Selected option identifiers |
| response_text | TEXT | Nullable | Text-based response |
| response_data | JSONB | Nullable | Structured response data |
| saved_at | TIMESTAMP | Not Null | Last response save time |
| created_at | TIMESTAMP | Not Null | Creation timestamp |
| updated_at | TIMESTAMP | Not Null | Last update timestamp |

### Table 7: assessment_submissions

Stores assessment submission records.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique submission ID |
| attempt_id | UUID | Foreign Key / Unique | Associated attempt |
| assessment_id | UUID | Foreign Key | Assessment identifier |
| learner_id | UUID | Foreign Key | Learner identifier |
| submission_status | VARCHAR(30) | Not Null | Pending Evaluation / Submitted / Processing |
| submitted_at | TIMESTAMP | Not Null | Submission timestamp |
| evaluation_reference | UUID | Nullable | Reference to M10 evaluation |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

M09 stores the submission and its status. The actual marks, grading result, and feedback are owned by M10.

## 7.2 Entity Relationship Diagram

```mermaid
erDiagram
    ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : contains
    QUESTIONS ||--o{ ASSESSMENT_QUESTIONS : assigned_to
    QUESTIONS ||--o{ QUESTION_OPTIONS : has
    ASSESSMENTS ||--o{ ASSESSMENT_ATTEMPTS : receives
    ASSESSMENT_ATTEMPTS ||--o{ ASSESSMENT_RESPONSES : contains
    ASSESSMENT_ATTEMPTS ||--o| ASSESSMENT_SUBMISSIONS : produces

    ASSESSMENTS {
        uuid id PK
        uuid organization_id FK
        uuid course_id FK
        uuid created_by FK
        varchar title
        varchar assessment_type
        decimal total_marks
        decimal passing_marks
        int duration_minutes
        int max_attempts
        varchar status
    }

    QUESTIONS {
        uuid id PK
        uuid organization_id FK
        uuid created_by FK
        text question_text
        varchar question_type
        varchar difficulty_level
        decimal default_marks
        boolean is_active
    }

    QUESTION_OPTIONS {
        uuid id PK
        uuid question_id FK
        text option_text
        int option_order
        boolean is_correct
    }

    ASSESSMENT_QUESTIONS {
        uuid id PK
        uuid assessment_id FK
        uuid question_id FK
        int question_order
        decimal marks
        boolean is_required
    }

    ASSESSMENT_ATTEMPTS {
        uuid id PK
        uuid assessment_id FK
        uuid learner_id FK
        int attempt_number
        varchar status
        timestamp started_at
        timestamp submitted_at
        timestamp expires_at
    }

    ASSESSMENT_RESPONSES {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        jsonb selected_option_ids
        text response_text
        jsonb response_data
    }

    ASSESSMENT_SUBMISSIONS {
        uuid id PK
        uuid attempt_id FK
        uuid assessment_id FK
        uuid learner_id FK
        varchar submission_status
        uuid evaluation_reference
        timestamp submitted_at
    }
```

## 7.3 Relationships

| Relationship | Description |
|---|---|
| Assessment → Assessment Questions | One assessment contains multiple question mappings. |
| Question → Question Options | One question can have multiple answer options. |
| Question → Assessment Questions | A reusable question can be associated with multiple assessments. |
| Assessment → Assessment Attempts | One assessment can have multiple learner attempts. |
| Assessment Attempt → Assessment Responses | One attempt contains multiple question responses. |
| Assessment Attempt → Assessment Submission | An attempt can have one final submission record. |

## 7.4 Database Constraints and Indexes

Recommended constraints:

- Assessment title must not be empty.
- Total marks must be greater than zero.
- Passing marks must not exceed total marks.
- Duration must be positive when a timed assessment is configured.
- Maximum attempts must be at least one.
- A question must belong to the same organization as the assessment.
- A question must not be mapped twice to the same assessment unless explicitly supported.
- Each attempt number must be unique per learner and assessment.
- Each question must have at most one response record per attempt.
- Each attempt must have at most one final submission record.
- Attempt status transitions must follow permitted state changes.

Recommended indexes:

```sql
CREATE INDEX idx_assessments_course
ON assessments(organization_id, course_id);

CREATE INDEX idx_assessments_status
ON assessments(organization_id, status);

CREATE INDEX idx_questions_org
ON questions(organization_id, question_type);

CREATE UNIQUE INDEX uq_assessment_question
ON assessment_questions(assessment_id, question_id);

CREATE UNIQUE INDEX uq_attempt_number
ON assessment_attempts(assessment_id, learner_id, attempt_number);

CREATE UNIQUE INDEX uq_attempt_question_response
ON assessment_responses(attempt_id, question_id);

CREATE UNIQUE INDEX uq_attempt_submission
ON assessment_submissions(attempt_id);
```

---

# 8. API Design

Base URL:

```text
/api/v1/assessments
```

All APIs must be protected through authentication, authorization, and organization-level access controls.

## 8.1 Instructor APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create an assessment |
| GET | `/` | Retrieve assessments |
| GET | `/:assessmentId` | Retrieve assessment details |
| PATCH | `/:assessmentId` | Update assessment configuration |
| DELETE | `/:assessmentId` | Archive or delete a draft assessment |
| POST | `/:assessmentId/questions` | Add questions to an assessment |
| DELETE | `/:assessmentId/questions/:questionId` | Remove a question |
| POST | `/:assessmentId/publish` | Publish assessment |
| POST | `/:assessmentId/archive` | Archive assessment |
| GET | `/:assessmentId/attempts` | Retrieve learner attempts |

## 8.2 Question Bank APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/questions` | Create a question |
| GET | `/questions` | Retrieve questions |
| GET | `/questions/:questionId` | Retrieve question details |
| PATCH | `/questions/:questionId` | Update a question |
| DELETE | `/questions/:questionId` | Deactivate a question |

## 8.3 Learner APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/:assessmentId/learner-view` | Retrieve learner-safe assessment details |
| POST | `/:assessmentId/attempts` | Start an assessment attempt |
| GET | `/attempts/:attemptId` | Retrieve current attempt |
| PUT | `/attempts/:attemptId/responses/:questionId` | Save a response |
| POST | `/attempts/:attemptId/submit` | Submit assessment |
| GET | `/attempts/:attemptId/submission` | Retrieve submission status |

## 8.4 API Request and Response Examples

### A. Create Assessment

**Endpoint**

```http
POST /api/v1/assessments
```

**Request Body**

```json
{
  "courseId": "course-uuid",
  "title": "JavaScript Fundamentals Test",
  "description": "Assessment covering JavaScript basics",
  "assessmentType": "QUIZ",
  "totalMarks": 40,
  "passingMarks": 24,
  "durationMinutes": 30,
  "maxAttempts": 2,
  "shuffleQuestions": true,
  "shuffleOptions": true
}
```

**Response**

```json
{
  "success": true,
  "message": "Assessment created successfully",
  "data": {
    "assessmentId": "assessment-uuid",
    "title": "JavaScript Fundamentals Test",
    "status": "DRAFT"
  }
}
```

### B. Create Question

**Endpoint**

```http
POST /api/v1/assessments/questions
```

**Request Body**

```json
{
  "questionText": "Which keyword declares a block-scoped variable?",
  "questionType": "MCQ",
  "difficultyLevel": "EASY",
  "defaultMarks": 2,
  "options": [
    {
      "optionText": "var",
      "isCorrect": false
    },
    {
      "optionText": "let",
      "isCorrect": true
    },
    {
      "optionText": "function",
      "isCorrect": false
    },
    {
      "optionText": "class",
      "isCorrect": false
    }
  ]
}
```

**Response**

```json
{
  "success": true,
  "message": "Question created successfully",
  "data": {
    "questionId": "question-uuid",
    "questionType": "MCQ"
  }
}
```

### C. Start Assessment Attempt

**Endpoint**

```http
POST /api/v1/assessments/{assessmentId}/attempts
```

**Response**

```json
{
  "success": true,
  "data": {
    "attemptId": "attempt-uuid",
    "assessmentId": "assessment-uuid",
    "attemptNumber": 1,
    "status": "IN_PROGRESS",
    "startedAt": "2026-11-09T06:30:00Z",
    "expiresAt": "2026-11-09T07:00:00Z",
    "questions": []
  }
}
```

The learner response must contain question content and safe answer options only. Correct-answer information must not be included.

### D. Save Assessment Response

**Endpoint**

```http
PUT /api/v1/assessments/attempts/{attemptId}/responses/{questionId}
```

**Request Body**

```json
{
  "selectedOptionIds": [
    "option-uuid"
  ]
}
```

**Response**

```json
{
  "success": true,
  "message": "Response saved successfully",
  "data": {
    "attemptId": "attempt-uuid",
    "questionId": "question-uuid",
    "saved": true
  }
}
```

### E. Submit Assessment

**Endpoint**

```http
POST /api/v1/assessments/attempts/{attemptId}/submit
```

**Response**

```json
{
  "success": true,
  "message": "Assessment submitted successfully",
  "data": {
    "submissionId": "submission-uuid",
    "attemptId": "attempt-uuid",
    "submissionStatus": "PENDING_EVALUATION"
  }
}
```

---

# 9. Core Workflows

## 9.1 Assessment Creation Workflow

1. Instructor opens the assessment management interface.
2. Instructor selects the course.
3. Instructor enters assessment details.
4. Instructor configures duration, marks, passing criteria, and attempts.
5. Instructor creates or selects questions from the question bank.
6. Questions are mapped to the assessment.
7. The system validates assessment configuration.
8. Assessment is saved with `DRAFT` status.
9. Instructor can review and publish the assessment.

## 9.2 Assessment Publishing Workflow

1. Instructor selects a draft assessment.
2. System checks whether all required configuration fields are available.
3. System verifies that questions are assigned.
4. System validates the total question marks against the configured assessment marks.
5. System verifies availability dates and attempt settings.
6. Instructor confirms publishing.
7. Assessment status changes to `PUBLISHED`.
8. Assessment becomes accessible to eligible learners according to scheduling rules.

## 9.3 Learner Attempt Workflow

1. Learner opens the course.
2. Learner selects an available assessment.
3. System verifies enrollment through M07.
4. System checks assessment publishing and availability.
5. System checks the learner's remaining attempts.
6. Attempt Management Service creates an attempt record.
7. Assessment questions are displayed to the learner.
8. Learner answers questions.
9. Responses are saved periodically or when the learner moves between questions.
10. Learner submits the assessment.
11. Attempt status changes to `SUBMITTED`.
12. Submission is sent to M10 for evaluation.

## 9.4 Assessment Submission Workflow

```mermaid
flowchart TD
    A[Learner Clicks Submit] --> B[Validate Attempt]
    B --> C{Attempt Active?}
    C -->|No| D[Reject Submission]
    C -->|Yes| E[Validate Responses]
    E --> F[Create Submission Record]
    F --> G[Mark Attempt Submitted]
    G --> H[Send to M10]
    H --> I[Evaluation Pending]
    I --> J[Send Completion Event to M08]
```

## 9.5 Assessment Expiry Workflow

1. System identifies attempts that have reached their expiry time.
2. Attempt status is checked.
3. If the attempt is still in progress, the system applies the configured expiry policy.
4. The attempt is automatically submitted or marked expired according to that policy.
5. Submission information is sent to M10 when automatic submission is enabled.
6. The learner cannot continue modifying an expired attempt.

---

# 10. Organization and Tenant Isolation

TETRAVATE supports multiple organizations.

Assessment data must be isolated at the organization level.

### Implementation Rules

1. Every assessment must contain an `organization_id`.
2. Questions must be associated with their owning organization.
3. Assessment-question mappings must not cross organization boundaries.
4. Organization context must be obtained from authenticated authorization data.
5. Instructors can manage assessments only for authorized courses.
6. Learners can access only assessments belonging to courses in which they are enrolled.
7. Learners must not access correct answers before submission.
8. Organization administrators can manage assessments only within their organization.
9. Cross-organization assessment access must be rejected.

---

# 11. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only authorized instructors and administrators can create assessments. |
| BR-02 | An assessment must be associated with a valid course. |
| BR-03 | An assessment cannot be published without valid questions. |
| BR-04 | Total question marks must match the configured assessment marks, unless partial or randomized question sets have explicit scoring rules. |
| BR-05 | Passing marks cannot exceed total marks. |
| BR-06 | Learners must have a valid enrollment to access an assessment. |
| BR-07 | Only published and currently available assessments can be attempted. |
| BR-08 | A learner cannot exceed the configured maximum attempt count. |
| BR-09 | A learner can save responses only for an active attempt. |
| BR-10 | Submitted attempts cannot be modified. |
| BR-11 | Correct answers must not be exposed before submission. |
| BR-12 | Duplicate submission requests must not create duplicate submissions. |
| BR-13 | Assessment questions must belong to the same organization as the assessment. |
| BR-14 | Timed assessments must enforce their configured expiry time on the server. |
| BR-15 | Assessment changes after publishing must not unexpectedly alter active attempts. |
| BR-16 | Evaluation and grading must be handled by M10. |
| BR-17 | Assessment completion events must be communicated to M08. |
| BR-18 | Assessment access and management must follow role-based permissions. |

---

# 12. Validation and Error Handling

## 12.1 Input Validation

| Field | Validation |
|---|---|
| title | Required and non-empty |
| courseId | Must reference a valid course |
| assessmentType | Must be an allowed assessment type |
| totalMarks | Must be greater than zero |
| passingMarks | Must be between zero and total marks |
| durationMinutes | Must be positive when time-limited |
| maxAttempts | Must be at least one |
| questionText | Required and non-empty |
| questionType | Must be a supported question type |
| defaultMarks | Must be greater than zero |
| options | Must satisfy question-type-specific rules |
| questionId | Must belong to the assessment |
| attemptId | Must belong to the authenticated learner |
| response | Must match the question type |

## 12.2 Error Responses

| HTTP Status | Error | Description |
|---|---|---|
| 400 | BAD_REQUEST | Invalid request data |
| 401 | UNAUTHORIZED | User is not authenticated |
| 403 | FORBIDDEN | User does not have permission |
| 404 | ASSESSMENT_NOT_FOUND | Assessment does not exist or is inaccessible |
| 404 | QUESTION_NOT_FOUND | Question does not exist |
| 409 | ASSESSMENT_ALREADY_PUBLISHED | Assessment cannot be changed through the requested operation |
| 409 | ATTEMPT_LIMIT_REACHED | Maximum attempts exceeded |
| 409 | ATTEMPT_ALREADY_SUBMITTED | Attempt has already been submitted |
| 422 | INVALID_ASSESSMENT | Assessment configuration is invalid |
| 422 | INVALID_RESPONSE | Response does not match question requirements |
| 422 | ASSESSMENT_EXPIRED | Attempt has expired |
| 500 | INTERNAL_SERVER_ERROR | Unexpected server error |

## 12.3 Reliability and Security Considerations

- Use database transactions for attempt creation and submission.
- Use idempotency keys or equivalent safeguards for submission requests.
- Enforce attempt expiry using server-side timestamps.
- Prevent duplicate attempts under concurrent requests.
- Avoid exposing answer keys through API responses.
- Maintain audit logs for assessment creation, publishing, and configuration changes.
- Protect active attempts from unexpected question changes.
- Use secure access controls for assessment and response data.

---

# 13. Testing Strategy

## 13.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Create assessment | Assessment created successfully |
| Create question | Question stored successfully |
| Add questions to assessment | Questions mapped successfully |
| Publish assessment | Assessment status becomes PUBLISHED |
| Start learner attempt | Attempt record created |
| Save learner response | Response stored successfully |
| Submit assessment | Submission record created |
| Exceed attempt limit | Request rejected |
| Submit expired attempt | Configured expiry behavior applied |
| Access another learner's attempt | Access denied |

## 13.2 Integration Testing

- Verify assessment creation with M05 course information.
- Verify learner enrollment with M07.
- Verify assessment completion integration with M08.
- Verify submission integration with M10.
- Verify question bank and assessment mappings.
- Verify database transaction behavior.
- Verify concurrent attempt creation and submission.

## 13.3 Performance Testing

- Test assessments with a large number of questions.
- Test simultaneous learner attempts.
- Test frequent response autosaving.
- Test simultaneous assessment submissions.
- Test question bank retrieval for large datasets.
- Test assessment reporting for courses with many learners.

## 13.4 Security Testing

- Verify unauthorized users cannot create assessments.
- Verify learners cannot modify assessment configurations.
- Verify correct answers are not exposed to learners.
- Verify learners cannot access another learner's attempt.
- Verify expired attempts cannot be modified.
- Verify cross-organization access is blocked.
- Verify duplicate submission requests do not create duplicate records.

---

# 14. Definition of Done

The M09 module will be considered complete when:

- [ ] Assessment creation and management are implemented.
- [ ] Assessment configuration is implemented.
- [ ] Question bank is implemented.
- [ ] Supported question types are implemented.
- [ ] Question-to-assessment mapping is implemented.
- [ ] Assessment publishing is implemented.
- [ ] Assessment scheduling is implemented.
- [ ] Learner attempt management is implemented.
- [ ] Learner response management is implemented.
- [ ] Assessment submission is implemented.
- [ ] Attempt limits and expiry handling are implemented.
- [ ] Integration with M07 is completed.
- [ ] Integration with M08 is completed.
- [ ] Submission integration with M10 is completed.
- [ ] Role-based access control is implemented.
- [ ] Organization-level isolation is implemented.
- [ ] Unit and integration tests pass.
- [ ] API documentation is completed.
- [ ] Security and performance testing are completed.

---

# 15. Pending Decisions

The following decisions should be finalized before implementation.

| No. | Decision | Description |
|---|---|---|
| 1 | Question Types | Finalize the question types supported in the first release. |
| 2 | Question Bank | Decide whether questions can be reused across multiple courses. |
| 3 | Randomization | Decide whether question and answer-option shuffling is required. |
| 4 | Assessment Timer | Decide how timed assessment expiry is handled. |
| 5 | Autosave | Decide the response autosave interval and retry strategy. |
| 6 | Maximum Attempts | Decide whether instructors can override attempt limits for individual learners. |
| 7 | Assessment Retakes | Define how additional attempts are granted. |
| 8 | Question Editing | Decide how question changes affect existing published assessments and active attempts. |
| 9 | Random Question Selection | Decide whether assessments can draw a random subset from a question bank. |
| 10 | Manual Evaluation | Define which question types require manual grading through M10. |
| 11 | Feedback Visibility | Decide when learners can view correct answers and explanations. |
| 12 | Assessment Security | Decide whether browser monitoring or proctoring is required. |
| 13 | Offline Support | Decide whether offline assessment attempts are supported. |
| 14 | Attempt Expiry | Decide whether expired attempts are automatically submitted or marked incomplete. |

---

# Module Dependency Summary

| Module | Dependency | Interaction |
|---|---|---|
| M03 — Authentication & Authorization | Required | Authenticates users and authorizes access |
| M04 — User Management | Required | Provides learner and instructor information |
| M05 — Course Management | Required | Provides course information |
| M07 — Enrollment Management | Required | Validates learner enrollment |
| M08 — Learning Progress Management | Integration | Receives assessment completion events |
| M10 — Evaluation & Grading | Required | Evaluates submissions and calculates grades |
| M11 — AI Management | Optional | May provide AI-generated questions |
| M12 — Personalized Learning & AI Assistant | Integration | May use assessment activity for learning recommendations |

---

**End of Document — M09 Assessment Management LLD**
