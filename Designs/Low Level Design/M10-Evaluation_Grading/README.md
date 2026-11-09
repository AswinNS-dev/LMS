# M10 — Evaluation & Grading
## Low-Level Design (LLD)

| Document Detail | Description |
|---|---|
| Project | TETRAVATE Learning Management System |
| Module ID | M10 |
| Module Name | Evaluation & Grading |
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

The Evaluation & Grading module is responsible for evaluating learner assessment submissions, calculating scores, managing grading workflows, and publishing evaluation results.

It receives submitted assessment attempts from M09 — Assessment Management and evaluates learner responses according to the configured answer keys, marking schemes, and grading rules.

The module supports both automatic and manual evaluation.

### Evaluation Types

- Automatic evaluation
- Manual evaluation
- Partial marking
- Negative marking, if configured
- Rubric-based evaluation
- Score calculation
- Grade assignment
- Feedback generation
- Result publication

### Example

A learner completes a JavaScript Fundamentals assessment containing 20 questions worth 40 marks.

| Evaluation Detail | Value |
|---|---:|
| Total Questions | 20 |
| Total Marks | 40 |
| Correct Answers | 15 |
| Incorrect Answers | 5 |
| Marks Obtained | 30 |
| Passing Marks | 24 |
| Final Result | Pass |

The system evaluates the submitted responses, calculates the final score, determines the result, and makes it available to authorized users.

---

# 2. Objectives

The main objectives of this module are:

1. Automatically evaluate objective-type questions.
2. Support manual evaluation of descriptive answers.
3. Calculate marks based on configured marking schemes.
4. Support partial and negative marking where applicable.
5. Assign grades based on configurable grading rules.
6. Allow instructors to review and update manual evaluations.
7. Generate evaluation feedback for learners.
8. Maintain evaluation history and audit records.
9. Publish assessment results.
10. Integrate with M09 for assessment submissions.
11. Integrate with M08 for progress and completion updates.
12. Provide evaluation data for reports and analytics.

---

# 3. Scope and Responsibilities

## 3.1 In Scope

| Feature | Description |
|---|---|
| Automatic Evaluation | Automatically evaluate supported objective questions. |
| Manual Evaluation | Allow instructors to evaluate descriptive responses. |
| Score Calculation | Calculate marks based on marking rules. |
| Partial Marking | Award partial marks where supported. |
| Negative Marking | Deduct marks when configured. |
| Grade Management | Assign grades based on configured grade boundaries. |
| Rubric Management | Define criteria for manual evaluation. |
| Feedback Management | Store feedback for evaluated responses. |
| Evaluation Review | Allow authorized instructors to review evaluations. |
| Result Publication | Publish evaluation results to learners. |
| Evaluation History | Maintain a history of score and grading changes. |
| Evaluation Reports | Provide assessment performance information. |

## 3.2 Out of Scope

| Feature | Responsible Module |
|---|---|
| Assessment Creation | M09 — Assessment Management |
| Question Creation | M09 — Assessment Management |
| Learner Attempt Management | M09 — Assessment Management |
| Learner Response Submission | M09 — Assessment Management |
| Course Creation | M05 — Course Management |
| Learning Content Management | M06 — Learning Content Management |
| Enrollment Management | M07 — Enrollment Management |
| Learning Progress Tracking | M08 — Learning Progress Management |
| AI Model Management | M11 — AI Management |
| AI-Based Learning Recommendations | M12 — Personalized Learning & AI Assistant |

## 3.3 Module Responsibilities

M10 owns:

- Evaluation records.
- Automatic grading logic.
- Manual grading workflows.
- Marking schemes.
- Rubrics and evaluation criteria.
- Score calculations.
- Grade assignment.
- Evaluation feedback.
- Result publication.
- Evaluation history.

M09 remains responsible for assessment definitions, learner attempts, questions, and submitted responses.

M10 must not modify the original assessment response records owned by M09.

---

# 4. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | Instructor grading and learner results interface |
| Backend | Node.js + Express.js | Evaluation and grading APIs |
| Database | PostgreSQL | Store evaluation results and grading records |
| ORM | Prisma ORM | Database operations |
| Validation | Zod / Joi | Validate grading requests |
| Authentication | JWT | Identify authenticated users |
| Authorization | Role-Based Access Control | Restrict evaluation permissions |
| Background Jobs | BullMQ / Redis | Process asynchronous evaluations |
| Cache | Redis | Cache grading configurations if required |
| Logging | Winston / Pino | Application logging |
| API Documentation | Swagger / OpenAPI | Document evaluation APIs |

---

# 5. System Architecture

## 5.1 Architecture Diagram

```mermaid
flowchart TD
    A[Instructor / Learner / Admin] --> B[React Frontend]
    B --> C[API Gateway / Backend Routes]
    C --> D[Authentication and Authorization]
    D --> E[Evaluation Controller]

    E --> F[Evaluation Service]
    F --> G[Evaluation Repository]
    G --> H[(PostgreSQL Database)]

    F --> I[Automatic Evaluation Engine]
    F --> J[Manual Evaluation Service]
    F --> K[Marking Scheme Service]
    F --> L[Grade Calculation Service]
    F --> M[Feedback Service]

    I --> N[Score Calculation Service]
    J --> N
    K --> N
    N --> L

    L --> O[Result Publication Service]
    O --> P[M09 Assessment Integration]
    O --> Q[M08 Progress Integration]
```

## 5.2 Architecture Explanation

1. Learner submits an assessment through M09.
2. M09 sends the submission reference and response data to M10.
3. M10 validates the submission and retrieves the relevant assessment configuration.
4. Automatic Evaluation Engine evaluates objective-type questions.
5. Descriptive answers are routed to the manual grading workflow.
6. Marking Scheme Service applies the configured marking rules.
7. Score Calculation Service calculates the total score.
8. Grade Calculation Service assigns the corresponding grade.
9. Feedback Service stores evaluation comments.
10. Result Publication Service publishes the final result.
11. M08 receives the appropriate completion or result event.

---

# 6. Component Design

## 6.1 Main Components

| Component | Responsibility |
|---|---|
| Evaluation Controller | Handles evaluation-related API requests. |
| Evaluation Service | Coordinates the complete evaluation process. |
| Evaluation Repository | Handles evaluation database operations. |
| Automatic Evaluation Engine | Evaluates objective-type responses. |
| Manual Evaluation Service | Handles instructor-based grading. |
| Marking Scheme Service | Applies marks, partial marks, and deductions. |
| Rubric Management Service | Manages grading criteria. |
| Score Calculation Service | Calculates final assessment scores. |
| Grade Calculation Service | Assigns grades based on configured boundaries. |
| Feedback Service | Manages evaluation feedback. |
| Result Publication Service | Publishes finalized evaluation results. |
| Evaluation History Service | Maintains evaluation change history. |
| Evaluation Integration Service | Communicates with M09 and M08. |

## 6.2 Component Diagram

```mermaid
flowchart TD
    A[Evaluation Controller] --> B[Evaluation Service]

    B --> C[Automatic Evaluation Engine]
    B --> D[Manual Evaluation Service]
    B --> E[Marking Scheme Service]
    B --> F[Rubric Management Service]

    C --> G[Score Calculation Service]
    D --> G
    E --> G
    F --> D

    G --> H[Grade Calculation Service]
    H --> I[Feedback Service]
    I --> J[Result Publication Service]

    J --> K[Evaluation History Service]
    J --> L[M09 Integration]
    J --> M[M08 Integration]

    B --> N[Evaluation Repository]
    G --> N
    H --> N
    I --> N
    J --> N

    N --> O[(PostgreSQL)]
```

## 6.3 Suggested Backend Folder Structure

```text
src/
│
├── modules/
│   │
│   └── evaluation/
│       │
│       ├── controllers/
│       │   ├── evaluation.controller.js
│       │   ├── grading.controller.js
│       │   ├── rubric.controller.js
│       │   └── result.controller.js
│       │
│       ├── services/
│       │   ├── evaluation.service.js
│       │   ├── auto-evaluation.service.js
│       │   ├── manual-evaluation.service.js
│       │   ├── marking-scheme.service.js
│       │   ├── rubric.service.js
│       │   ├── score-calculation.service.js
│       │   ├── grade-calculation.service.js
│       │   ├── feedback.service.js
│       │   ├── result-publication.service.js
│       │   └── evaluation-history.service.js
│       │
│       ├── repositories/
│       │   └── evaluation.repository.js
│       │
│       ├── routes/
│       │   ├── evaluation.routes.js
│       │   ├── grading.routes.js
│       │   └── result.routes.js
│       │
│       ├── validators/
│       │   ├── evaluation.validator.js
│       │   ├── grading.validator.js
│       │   └── rubric.validator.js
│       │
│       ├── middlewares/
│       │   └── evaluation-access.middleware.js
│       │
│       ├── constants/
│       │   └── evaluation.constants.js
│       │
│       └── tests/
│           ├── evaluation.service.test.js
│           ├── auto-evaluation.test.js
│           ├── manual-evaluation.test.js
│           └── score-calculation.test.js
│
├── config/
├── middlewares/
├── utils/
└── app.js
```

---

# 7. Database Design

PostgreSQL will be used to store evaluation records, question-level marks, grading configurations, rubrics, feedback, and result publication information.

## 7.1 Database Tables

### Table 1: evaluations

Stores the overall evaluation record for an assessment submission.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique evaluation ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| assessment_id | UUID | Foreign Key | Assessment reference from M09 |
| attempt_id | UUID | Foreign Key / Unique | Submitted attempt reference |
| learner_id | UUID | Foreign Key / Indexed | Learner identifier |
| total_marks | DECIMAL(8,2) | Not Null | Maximum assessment marks |
| obtained_marks | DECIMAL(8,2) | Default 0 | Marks obtained |
| percentage | DECIMAL(5,2) | Default 0 | Evaluation percentage |
| grade | VARCHAR(20) | Nullable | Assigned grade |
| result_status | VARCHAR(30) | Not Null | Pass / Fail / Pending |
| evaluation_status | VARCHAR(30) | Not Null | Pending / Auto Graded / Manual Review / Completed |
| evaluated_at | TIMESTAMP | Nullable | Evaluation completion time |
| published_at | TIMESTAMP | Nullable | Result publication time |
| created_at | TIMESTAMP | Not Null | Creation timestamp |
| updated_at | TIMESTAMP | Not Null | Last update timestamp |

### Table 2: question_evaluations

Stores evaluation results for individual questions.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique question evaluation ID |
| evaluation_id | UUID | Foreign Key | Associated evaluation |
| question_id | UUID | Foreign Key | Question reference from M09 |
| awarded_marks | DECIMAL(8,2) | Default 0 | Marks awarded |
| maximum_marks | DECIMAL(8,2) | Not Null | Maximum question marks |
| evaluation_type | VARCHAR(30) | Not Null | Automatic / Manual |
| evaluation_status | VARCHAR(30) | Not Null | Pending / Completed |
| evaluator_id | UUID | Nullable | Instructor who evaluated |
| evaluated_at | TIMESTAMP | Nullable | Evaluation timestamp |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

### Table 3: grading_schemes

Stores grading configurations for assessments or courses.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique grading scheme ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| course_id | UUID | Nullable | Associated course |
| assessment_id | UUID | Nullable | Associated assessment |
| scheme_name | VARCHAR(255) | Not Null | Grading scheme name |
| passing_percentage | DECIMAL(5,2) | Not Null | Minimum passing percentage |
| is_active | BOOLEAN | Default True | Scheme status |
| created_by | UUID | Foreign Key | Creator |
| created_at | TIMESTAMP | Not Null | Creation timestamp |
| updated_at | TIMESTAMP | Not Null | Last update timestamp |

### Table 4: grade_boundaries

Stores percentage ranges used for grade assignment.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique boundary ID |
| grading_scheme_id | UUID | Foreign Key | Associated grading scheme |
| grade_label | VARCHAR(20) | Not Null | Grade label |
| minimum_percentage | DECIMAL(5,2) | Not Null | Minimum percentage |
| maximum_percentage | DECIMAL(5,2) | Not Null | Maximum percentage |
| grade_point | DECIMAL(4,2) | Nullable | Optional grade point |

### Table 5: evaluation_rubrics

Stores rubric definitions for manual evaluation.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique rubric ID |
| organization_id | UUID | Foreign Key / Indexed | Organization identifier |
| assessment_id | UUID | Foreign Key | Associated assessment |
| question_id | UUID | Foreign Key | Associated question |
| title | VARCHAR(255) | Not Null | Rubric title |
| description | TEXT | Nullable | Rubric description |
| maximum_marks | DECIMAL(8,2) | Not Null | Maximum rubric marks |
| created_by | UUID | Foreign Key | Rubric creator |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

### Table 6: rubric_criteria

Stores individual criteria within a grading rubric.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique criterion ID |
| rubric_id | UUID | Foreign Key | Associated rubric |
| criterion_name | VARCHAR(255) | Not Null | Criterion name |
| criterion_description | TEXT | Nullable | Criterion description |
| maximum_marks | DECIMAL(8,2) | Not Null | Maximum marks for criterion |
| display_order | INTEGER | Not Null | Display order |

### Table 7: evaluation_feedback

Stores feedback provided during evaluation.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique feedback ID |
| evaluation_id | UUID | Foreign Key | Associated evaluation |
| question_evaluation_id | UUID | Nullable / Foreign Key | Question-level evaluation |
| evaluator_id | UUID | Nullable | Feedback provider |
| feedback_text | TEXT | Nullable | Feedback content |
| feedback_type | VARCHAR(30) | Not Null | General / Question Level |
| created_at | TIMESTAMP | Not Null | Creation timestamp |

### Table 8: evaluation_history

Stores historical evaluation changes.

| Column | Data Type | Constraints | Description |
|---|---|---|---|
| id | UUID | Primary Key | Unique history ID |
| evaluation_id | UUID | Foreign Key | Associated evaluation |
| changed_by | UUID | Foreign Key | User who made the change |
| previous_marks | DECIMAL(8,2) | Nullable | Previous score |
| new_marks | DECIMAL(8,2) | Nullable | Updated score |
| previous_status | VARCHAR(30) | Nullable | Previous evaluation status |
| new_status | VARCHAR(30) | Not Null | Updated evaluation status |
| change_reason | TEXT | Nullable | Reason for change |
| changed_at | TIMESTAMP | Not Null | Change timestamp |

## 7.2 Entity Relationship Diagram

```mermaid
erDiagram
    EVALUATIONS ||--o{ QUESTION_EVALUATIONS : contains
    EVALUATIONS ||--o{ EVALUATION_FEEDBACK : receives
    EVALUATIONS ||--o{ EVALUATION_HISTORY : records

    GRADING_SCHEMES ||--o{ GRADE_BOUNDARIES : defines

    EVALUATION_RUBRICS ||--o{ RUBRIC_CRITERIA : contains

    EVALUATIONS {
        uuid id PK
        uuid organization_id FK
        uuid assessment_id FK
        uuid attempt_id FK
        uuid learner_id FK
        decimal total_marks
        decimal obtained_marks
        decimal percentage
        varchar grade
        varchar result_status
        varchar evaluation_status
    }

    QUESTION_EVALUATIONS {
        uuid id PK
        uuid evaluation_id FK
        uuid question_id FK
        decimal awarded_marks
        decimal maximum_marks
        varchar evaluation_type
        varchar evaluation_status
        uuid evaluator_id
    }

    GRADING_SCHEMES {
        uuid id PK
        uuid organization_id FK
        uuid course_id
        uuid assessment_id
        varchar scheme_name
        decimal passing_percentage
        boolean is_active
    }

    GRADE_BOUNDARIES {
        uuid id PK
        uuid grading_scheme_id FK
        varchar grade_label
        decimal minimum_percentage
        decimal maximum_percentage
        decimal grade_point
    }

    EVALUATION_RUBRICS {
        uuid id PK
        uuid organization_id FK
        uuid assessment_id FK
        uuid question_id FK
        varchar title
        decimal maximum_marks
    }

    RUBRIC_CRITERIA {
        uuid id PK
        uuid rubric_id FK
        varchar criterion_name
        decimal maximum_marks
        int display_order
    }

    EVALUATION_FEEDBACK {
        uuid id PK
        uuid evaluation_id FK
        uuid question_evaluation_id
        uuid evaluator_id
        text feedback_text
        varchar feedback_type
    }

    EVALUATION_HISTORY {
        uuid id PK
        uuid evaluation_id FK
        uuid changed_by FK
        decimal previous_marks
        decimal new_marks
        varchar previous_status
        varchar new_status
        timestamp changed_at
    }
```

## 7.3 Relationships

| Relationship | Description |
|---|---|
| Evaluation → Question Evaluations | One evaluation contains multiple question-level evaluation records. |
| Evaluation → Feedback | One evaluation can contain multiple feedback records. |
| Evaluation → Evaluation History | One evaluation can have multiple historical changes. |
| Grading Scheme → Grade Boundaries | One grading scheme contains multiple grade ranges. |
| Evaluation Rubric → Rubric Criteria | One rubric contains multiple grading criteria. |
| Assessment Attempt → Evaluation | A submitted attempt can have one final evaluation record. |

## 7.4 Database Constraints and Indexes

Recommended constraints:

- One evaluation record per submitted attempt.
- Awarded marks must not exceed maximum marks unless a specific bonus-marking rule permits it.
- Percentage must remain between 0 and 100.
- Grade boundaries must not overlap.
- Grade minimum percentages must not exceed maximum percentages.
- Rubric criterion marks must not exceed the rubric's maximum marks in aggregate.
- Only authorized evaluators can update manual grading records.
- Published results must retain their evaluation history.
- Evaluation records must be associated with the correct organization.

Recommended indexes:

```sql
CREATE UNIQUE INDEX uq_evaluation_attempt
ON evaluations(attempt_id);

CREATE INDEX idx_evaluation_learner
ON evaluations(organization_id, learner_id);

CREATE INDEX idx_evaluation_assessment
ON evaluations(organization_id, assessment_id);

CREATE INDEX idx_question_evaluation
ON question_evaluations(evaluation_id);

CREATE INDEX idx_evaluation_history
ON evaluation_history(evaluation_id, changed_at);

CREATE INDEX idx_grading_scheme
ON grading_schemes(organization_id, assessment_id);
```

---

# 8. API Design

Base URL:

```text
/api/v1/evaluations
```

All APIs must be protected through authentication and role-based authorization.

## 8.1 Evaluation APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/submissions/:submissionId/evaluate` | Initiate evaluation |
| GET | `/:evaluationId` | Retrieve evaluation details |
| GET | `/assessments/:assessmentId` | Retrieve assessment evaluations |
| GET | `/learners/:learnerId` | Retrieve learner evaluation history |
| POST | `/:evaluationId/recalculate` | Recalculate evaluation where authorized |

## 8.2 Manual Grading APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/manual/pending` | Retrieve pending manual evaluations |
| GET | `/:evaluationId/questions/:questionId` | Retrieve a question for grading |
| PATCH | `/:evaluationId/questions/:questionId/grade` | Submit manual marks |
| POST | `/:evaluationId/review` | Complete grading review |

## 8.3 Grading Scheme and Rubric APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/grading-schemes` | Create grading scheme |
| GET | `/grading-schemes` | Retrieve grading schemes |
| PATCH | `/grading-schemes/:schemeId` | Update grading scheme |
| POST | `/rubrics` | Create evaluation rubric |
| GET | `/rubrics/:rubricId` | Retrieve rubric |
| PATCH | `/rubrics/:rubricId` | Update rubric |

## 8.4 Result APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/:evaluationId/publish` | Publish evaluation result |
| GET | `/my-results` | Retrieve learner's results |
| GET | `/my-results/:evaluationId` | Retrieve individual result |
| GET | `/reports/assessment/:assessmentId` | Retrieve assessment performance report |

## 8.5 API Request and Response Examples

### A. Initiate Evaluation

**Endpoint**

```http
POST /api/v1/evaluations/submissions/{submissionId}/evaluate
```

**Request Body**

```json
{
  "evaluationMode": "AUTOMATIC"
}
```

**Response**

```json
{
  "success": true,
  "message": "Evaluation initiated successfully",
  "data": {
    "evaluationId": "evaluation-uuid",
    "evaluationStatus": "PROCESSING"
  }
}
```

### B. Submit Manual Grade

**Endpoint**

```http
PATCH /api/v1/evaluations/{evaluationId}/questions/{questionId}/grade
```

**Request Body**

```json
{
  "awardedMarks": 8,
  "feedback": "Good explanation with minor omissions."
}
```

**Response**

```json
{
  "success": true,
  "message": "Question evaluated successfully",
  "data": {
    "questionId": "question-uuid",
    "awardedMarks": 8,
    "evaluationStatus": "COMPLETED"
  }
}
```

### C. Retrieve Evaluation Result

**Endpoint**

```http
GET /api/v1/evaluations/{evaluationId}
```

**Response**

```json
{
  "success": true,
  "data": {
    "evaluationId": "evaluation-uuid",
    "assessmentId": "assessment-uuid",
    "learnerId": "learner-uuid",
    "totalMarks": 40,
    "obtainedMarks": 30,
    "percentage": 75,
    "grade": "B",
    "resultStatus": "PASS",
    "evaluationStatus": "COMPLETED"
  }
}
```

### D. Publish Result

**Endpoint**

```http
POST /api/v1/evaluations/{evaluationId}/publish
```

**Response**

```json
{
  "success": true,
  "message": "Evaluation result published successfully",
  "data": {
    "evaluationId": "evaluation-uuid",
    "resultStatus": "PUBLISHED",
    "publishedAt": "2026-11-09T07:30:00Z"
  }
}
```

---

# 9. Core Workflows

## 9.1 Automatic Evaluation Workflow

1. Learner submits an assessment through M09.
2. M09 sends the submission reference to M10.
3. M10 retrieves the submitted responses and assessment configuration.
4. Evaluation Service identifies automatically gradable questions.
5. Automatic Evaluation Engine compares responses against the answer key.
6. Marking Scheme Service applies the configured marking rules.
7. Score Calculation Service calculates question-level and total marks.
8. Grade Calculation Service assigns a grade when applicable.
9. Evaluation record is updated.
10. Result is published according to the configured publication policy.

## 9.2 Manual Evaluation Workflow

1. Learner submits an assessment.
2. M10 identifies questions that require manual evaluation.
3. Automatic evaluation is performed for supported objective questions.
4. Descriptive responses are added to the instructor's pending evaluation queue.
5. Instructor opens the response.
6. Instructor reviews the answer and applicable rubric.
7. Instructor assigns marks and provides feedback.
8. Manual Evaluation Service validates the awarded marks.
9. Score Calculation Service recalculates the overall score.
10. Evaluation is marked complete when all required grading is finished.
11. Authorized instructor publishes the result.

## 9.3 Score Calculation Workflow

Example:

| Question | Maximum Marks | Awarded Marks |
|---|---:|---:|
| Q1 | 2 | 2 |
| Q2 | 2 | 2 |
| Q3 | 4 | 3 |
| Q4 | 4 | 2 |
| Q5 | 8 | 6 |
| **Total** | **20** | **15** |

Formula:

```text
Percentage = (Obtained Marks / Total Marks) × 100
```

Example:

```text
Percentage = (15 / 20) × 100
Percentage = 75%
```

The system then compares the percentage with the configured grade boundaries and passing criteria.

## 9.4 Evaluation and Publication Workflow

```mermaid
flowchart TD
    A[Receive Submission from M09] --> B[Create Evaluation Record]
    B --> C[Identify Question Types]

    C --> D[Automatic Evaluation]
    C --> E[Manual Evaluation Queue]

    D --> F[Calculate Automatic Marks]
    E --> G[Instructor Grades Responses]

    F --> H{All Questions Evaluated?}
    G --> H

    H -->|No| I[Keep Evaluation Pending]
    I --> E

    H -->|Yes| J[Calculate Final Score]
    J --> K[Assign Grade]
    K --> L[Generate Feedback]
    L --> M[Mark Evaluation Complete]
    M --> N[Publish Result]
    N --> O[Notify M08]
```

## 9.5 Result Publication Workflow

1. Evaluation must be completed.
2. System verifies that all required questions have been evaluated.
3. Final marks and grade are calculated.
4. Authorized instructor or configured automatic publication policy approves publication.
5. Evaluation status changes to `PUBLISHED`.
6. Result becomes available to the learner.
7. Evaluation history records the publication event.
8. M08 receives the appropriate assessment result event.

---

# 10. Organization and Tenant Isolation

TETRAVATE supports multiple organizations.

Evaluation information must be isolated at the organization level.

### Implementation Rules

1. Every evaluation record must contain an `organization_id`.
2. Organization context must be obtained from authenticated authorization data.
3. Evaluation data must be linked to valid assessment and attempt references from M09.
4. Instructors can evaluate only submissions from their authorized courses.
5. Learners can access only their own published results.
6. Organization administrators can access evaluation records within their organization.
7. Cross-organization evaluation access must be rejected.
8. Grading schemes and rubrics must follow organization-level access rules.
9. All manual grading changes must be recorded in evaluation history.

---

# 11. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only valid submitted attempts can be evaluated. |
| BR-02 | Each submitted attempt can have only one final evaluation record. |
| BR-03 | Objective questions can be evaluated automatically when supported. |
| BR-04 | Descriptive questions must be routed for manual evaluation unless another approved evaluation method is configured. |
| BR-05 | Awarded marks cannot exceed the configured maximum marks. |
| BR-06 | Partial marking must follow the configured marking scheme. |
| BR-07 | Negative marking can be applied only when explicitly configured. |
| BR-08 | Final score must be calculated from question-level evaluation records. |
| BR-09 | Grade assignment must follow the active grading scheme. |
| BR-10 | Results cannot be published while required evaluations remain pending. |
| BR-11 | Only authorized instructors can perform manual grading. |
| BR-12 | Learners can view only their own published results. |
| BR-13 | Changes to published grades must be authorized and recorded in history. |
| BR-14 | Evaluation feedback must be associated with the correct evaluation or question. |
| BR-15 | Organization-level isolation must be enforced. |
| BR-16 | Duplicate evaluation requests must not create duplicate evaluation records. |
| BR-17 | M08 must receive the relevant completion event after the evaluation reaches the configured final state. |
| BR-18 | The original learner responses owned by M09 must remain unchanged during evaluation. |

---

# 12. Validation and Error Handling

## 12.1 Input Validation

| Field | Validation |
|---|---|
| submissionId | Must reference a valid submitted assessment |
| evaluationId | Must reference an existing evaluation |
| awardedMarks | Must be non-negative and within the configured maximum |
| totalMarks | Must be greater than zero |
| percentage | Must be between 0 and 100 |
| grade | Must match an active grading scheme boundary |
| feedback | Must satisfy configured length restrictions |
| rubricId | Must reference a valid rubric |
| evaluatorId | Must belong to an authorized instructor |
| gradingSchemeId | Must reference an active grading scheme |

## 12.2 Error Responses

| HTTP Status | Error | Description |
|---|---|---|
| 400 | BAD_REQUEST | Invalid request data |
| 401 | UNAUTHORIZED | User is not authenticated |
| 403 | FORBIDDEN | User does not have evaluation permission |
| 404 | EVALUATION_NOT_FOUND | Evaluation does not exist |
| 404 | SUBMISSION_NOT_FOUND | Submission does not exist |
| 409 | ALREADY_EVALUATED | Submission already has a completed evaluation |
| 409 | RESULT_ALREADY_PUBLISHED | Result has already been published |
| 422 | INVALID_MARKS | Awarded marks exceed permitted values |
| 422 | INCOMPLETE_EVALUATION | Required questions are not evaluated |
| 422 | INVALID_GRADING_SCHEME | Grading configuration is invalid |
| 500 | INTERNAL_SERVER_ERROR | Unexpected server error |

## 12.3 Reliability Considerations

- Use database transactions when finalizing evaluation results.
- Use idempotency controls for evaluation requests.
- Ensure repeated evaluation jobs do not create duplicate records.
- Maintain evaluation history for manual grade changes.
- Use background jobs for large-scale automatic evaluation.
- Protect published results from unauthorized modifications.
- Ensure score recalculation is deterministic.
- Keep the original submission data unchanged.

---

# 13. Testing Strategy

## 13.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Evaluate correct MCQ answer | Full marks awarded |
| Evaluate incorrect MCQ answer | Configured incorrect-answer marks applied |
| Evaluate partially correct response | Partial marks applied where supported |
| Evaluate descriptive answer | Added to manual grading queue |
| Submit manual marks | Marks stored successfully |
| Calculate final score | Correct total calculated |
| Assign grade | Correct grade assigned |
| Publish completed evaluation | Result becomes available |
| Publish incomplete evaluation | Request rejected |
| Update published grade | Authorized change recorded in history |

## 13.2 Integration Testing

- Verify submission integration with M09.
- Verify automatic evaluation against assessment answer keys.
- Verify manual grading with rubrics.
- Verify grade calculation using grading schemes.
- Verify result publication.
- Verify evaluation completion integration with M08.
- Verify evaluation history generation.
- Verify database transaction behavior.

## 13.3 Performance Testing

- Test bulk automatic evaluation.
- Test simultaneous evaluation requests.
- Test large descriptive-answer grading queues.
- Test result retrieval for large learner groups.
- Test score recalculation for assessments with many questions.
- Test background evaluation job processing.

## 13.4 Security Testing

- Verify learners cannot modify their own marks.
- Verify instructors cannot grade unauthorized courses.
- Verify cross-organization evaluation access is blocked.
- Verify published results cannot be modified without permission.
- Verify evaluation history cannot be altered by unauthorized users.
- Verify submission data cannot be changed through evaluation APIs.

---

# 14. Definition of Done

The M10 module will be considered complete when:

- [ ] Evaluation database tables are implemented.
- [ ] Automatic evaluation is implemented.
- [ ] Manual evaluation is implemented.
- [ ] Partial marking is supported where configured.
- [ ] Negative marking is supported where configured.
- [ ] Grading schemes are implemented.
- [ ] Grade boundaries are implemented.
- [ ] Rubric management is implemented.
- [ ] Question-level evaluation is implemented.
- [ ] Total score calculation is implemented.
- [ ] Evaluation feedback is implemented.
- [ ] Result publication is implemented.
- [ ] Evaluation history is maintained.
- [ ] M09 submission integration is completed.
- [ ] M08 progress integration is completed.
- [ ] Role-based access control is implemented.
- [ ] Organization-level isolation is implemented.
- [ ] Unit and integration tests pass.
- [ ] API documentation is completed.
- [ ] Performance and security testing are completed.

---

# 15. Pending Decisions

The following decisions should be finalized before implementation.

| No. | Decision | Description |
|---|---|---|
| 1 | Automatic Grading | Finalize the question types supported for automatic evaluation. |
| 2 | Manual Grading | Decide whether all descriptive questions require instructor evaluation. |
| 3 | Partial Marking | Define how partial marks are awarded. |
| 4 | Negative Marking | Decide whether negative marking is enabled and configurable per assessment. |
| 5 | Grading Scheme | Decide whether grading schemes are configured at organization, course, or assessment level. |
| 6 | Grade Boundaries | Finalize the grade ranges and grade labels. |
| 7 | Rubric System | Decide whether rubrics are mandatory for descriptive answers. |
| 8 | Re-evaluation | Define who can request or perform re-evaluation. |
| 9 | Result Publication | Decide whether results are published automatically or manually. |
| 10 | Feedback Visibility | Decide when learners can view detailed feedback and correct answers. |
| 11 | Grade Modification | Define the approval process for changing published grades. |
| 12 | AI-Assisted Evaluation | Decide whether AI-based grading assistance will be introduced through M11. |
| 13 | Evaluation SLA | Define expected turnaround time for manual evaluations. |
| 14 | Result Notifications | Decide which notification channels are required when results are published. |

---

# Module Dependency Summary

| Module | Dependency | Interaction |
|---|---|---|
| M03 — Authentication & Authorization | Required | Authenticates users and authorizes grading operations |
| M04 — User Management | Required | Provides learner and instructor information |
| M05 — Course Management | Required | Provides course and assessment context |
| M08 — Learning Progress Management | Integration | Receives assessment completion and result events |
| M09 — Assessment Management | Required | Provides assessment submissions, questions, and responses |
| M11 — AI Management | Optional | May provide AI-assisted evaluation capabilities |
| M12 — Personalized Learning & AI Assistant | Integration | May consume evaluation results for personalized learning recommendations |

---

**End of Document — M10 Evaluation & Grading LLD**
