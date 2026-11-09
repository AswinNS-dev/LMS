# TETRAVATE LMS – M13 Analytics & Reporting
## Low-Level Design (LLD)

| Document Detail | Value |
|---|---|
| Project | TETRAVATE LMS |
| Module ID | M13 |
| Module Name | Analytics & Reporting |
| Document Type | Low-Level Design |
| Version | 1.0 |
| Status | Draft – Pending Review |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Architecture | Layered Modular Architecture |

---

# Table of Contents

| No. | Section | Description |
|---|---|---|
| 1 | [Module Overview](#1-module-overview) | Purpose and scope |
| 2 | [Module Responsibilities](#2-module-responsibilities) | Included and excluded functionality |
| 3 | [Technical Architecture](#3-technical-architecture) | Components and architecture diagram |
| 4 | [Data Sources and Metrics](#4-data-sources-and-metrics) | Data collected and calculated |
| 5 | [Database Design](#5-database-design) | Data storage approach |
| 6 | [API Design](#6-api-design) | Analytics endpoints |
| 7 | [Main Workflows](#7-main-workflows) | Dashboard and report generation |
| 8 | [Business Rules](#8-business-rules) | Reporting and calculation rules |
| 9 | [Error Handling](#9-error-handling) | Error codes and responses |
| 10 | [Testing Plan](#10-testing-plan) | Test scenarios |
| 11 | [Definition of Done](#11-definition-of-done) | Completion criteria |
| 12 | [Pending Decisions](#12-pending-decisions) | Items requiring confirmation |

---

# 1. Module Overview

## 1.1 Purpose

The Analytics & Reporting module provides organizations with insights into learning activities, course performance, learner progress, and assessment results.

It helps Organization Admins and Instructors understand how learners interact with courses and identify areas that require improvement.

## 1.2 Primary Users

- Platform Admin (platform-level reporting, if included in scope)
- Organization Admin
- Instructor

## 1.3 Technical Decisions

| Area | Proposed Decision |
|---|---|
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Data Source | Existing LMS module data |
| Architecture | Layered Modular Architecture |
| Report Generation | On-demand initially |
| Data Visualization | Frontend charts and dashboards |
| Export | CSV initially; PDF subject to requirements |

## 1.4 Module Dependencies

| Module ID | Module Name | Data Required |
|---|---|---|
| M02 | Organization Management | Organization information |
| M04 | User Management | User and role information |
| M05 | Course Management | Course information and status |
| M07 | Enrollment Management | Enrollment records |
| M08 | Learning Progress Management | Learner progress and completion |
| M09 | Assessment Management | Assessment information |
| M10 | Evaluation & Grading | Scores and grading results |

---

# 2. Module Responsibilities

## 2.1 Included Responsibilities

- Display organization-level learning dashboards.
- Display course performance statistics.
- Display learner enrollment statistics.
- Track course completion rates.
- Display learner progress.
- Display assessment performance.
- Generate reports based on selected filters.
- Provide date-based reporting.
- Export reports in CSV format.
- Apply role-based and organization-level data access.

## 2.2 Excluded Responsibilities

| Responsibility | Responsible Module |
|---|---|
| Creating courses | M05 |
| Enrolling learners | M07 |
| Tracking individual learning activity | M08 |
| Creating assessments | M09 |
| Evaluating and grading assessments | M10 |
| Sending notifications | M14 |

M13 only reads and processes information produced by these modules. It does not modify their operational records.

---

# 3. Technical Architecture

## 3.1 Architecture Overview

M13 follows the layered architecture used throughout TETRAVATE LMS.

| Component | Responsibility |
|---|---|
| Analytics Routes | Defines analytics API endpoints |
| Analytics Controller | Handles incoming requests |
| Analytics Service | Calculates and prepares analytics |
| Analytics Repository | Retrieves information from the database |
| Metrics Calculator | Calculates completion rates, averages, and other metrics |
| Report Service | Generates filtered reports |
| Export Service | Generates CSV files |
| Authentication Middleware | Verifies user identity |
| Authorization Middleware | Checks reporting permissions |

## 3.2 Architecture Diagram

```mermaid
flowchart TD
    A[Organization Admin / Instructor]
    B[Analytics Dashboard]
    C[Analytics API Routes]
    D[Analytics Controller]
    E[Analytics Service]
    F[Metrics Calculator]
    G[Analytics Repository]
    H[(PostgreSQL Database)]

    I[M05 Course Management]
    J[M07 Enrollment Management]
    K[M08 Learning Progress]
    L[M10 Evaluation & Grading]

    M[Report Service]
    N[CSV Export Service]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    E --> G
    G --> H

    I --> H
    J --> H
    K --> H
    L --> H

    E --> M
    M --> N
    N --> B
```

The diagram represents logical data dependencies. Other LMS modules own their operational records; M13 reads the relevant information through approved data access interfaces or reporting queries.

## 3.3 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── analytics/
│       ├── analytics.routes.js
│       ├── analytics.controller.js
│       ├── analytics.service.js
│       ├── analytics.repository.js
│       ├── metrics.calculator.js
│       ├── report.service.js
│       ├── export.service.js
│       ├── analytics.validator.js
│       └── analytics.constants.js
│
├── middleware/
│   ├── authenticate.js
│   ├── authorize.js
│   └── error-handler.js
│
└── app.js
```

---

# 4. Data Sources and Metrics

## 4.1 Data Sources

| Source Module | Required Information |
|---|---|
| M05 | Course ID, title, category, status |
| M07 | Enrollment records and enrollment dates |
| M08 | Progress percentage and completion status |
| M09 | Assessment information |
| M10 | Assessment scores and grading results |
| M04 | Learner and instructor information |

## 4.2 Main Analytics Metrics

| Metric | Description | Calculation |
|---|---|---|
| Total Courses | Number of courses in the organization | Count of eligible courses |
| Published Courses | Number of published courses | Count where status = Published |
| Total Learners | Number of distinct enrolled learners | Count distinct learner IDs |
| Total Enrollments | Number of enrollment records | Count of enrollments |
| Course Completion Rate | Percentage of enrollments completed | Completed enrollments / Eligible enrollments × 100 |
| Average Progress | Average learner progress | Sum of progress percentages / Eligible progress records |
| Average Assessment Score | Average assessment result | Sum of valid scores / Number of valid scores |
| Active Learners | Learners active within a selected period | Distinct learners with qualifying activity |

Metric definitions, especially active learner activity and completion eligibility, must be agreed upon before implementation.

## 4.3 Dashboard Filters

The dashboard should support:

- Date range.
- Course.
- Course category.
- Learner.
- Enrollment status.
- Course status.

Filters must be restricted according to the user's permissions.

---

# 5. Database Design

## 5.1 Database Approach

M13 will initially use the existing LMS database records.

It should not duplicate course, enrollment, progress, or assessment data unnecessarily.

The analytics module can use optimized read queries and database views where useful.

## 5.2 Existing Tables Used

| Source Table | Source Module | Purpose |
|---|---|---|
| courses | M05 | Course information |
| enrollments | M07 | Enrollment statistics |
| learning_progress | M08 | Progress and completion statistics |
| assessments | M09 | Assessment information |
| assessment_results | M10 | Assessment performance |
| users | M04 | Learner and instructor information |

Actual table names and schemas must be aligned with the corresponding module LLDs.

## 5.3 New Tables

No mandatory new table is required for the initial M13 implementation.

If dashboard performance becomes a problem, we can introduce:
- Analytics summary tables.
- Scheduled reporting snapshots.
- Aggregated metrics tables.

These should only be added when there is a measurable performance or reporting requirement.

---

# 6. API Design

Base URL:

`/api/v1/analytics`

## 6.1 Dashboard APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /dashboard/overview | Overall dashboard statistics |
| GET | /dashboard/courses | Course performance statistics |
| GET | /dashboard/learners | Learner activity and progress |
| GET | /dashboard/assessments | Assessment performance statistics |

## 6.2 Reporting APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /reports/course-completion | Course completion report |
| GET | /reports/enrollments | Enrollment report |
| GET | /reports/learner-progress | Learner progress report |
| GET | /reports/assessment-performance | Assessment performance report |
| GET | /reports/export | Export filtered report as CSV |

## 6.3 Example Dashboard Request

```http
GET /api/v1/analytics/dashboard/overview?startDate=2026-10-01&endDate=2026-10-31
```

## 6.4 Example Response

```json
{
  "success": true,
  "data": {
    "totalCourses": 25,
    "publishedCourses": 20,
    "totalLearners": 350,
    "totalEnrollments": 520,
    "completionRate": 72.5,
    "averageProgress": 68.4,
    "averageAssessmentScore": 81.2
  }
}
```

These values are illustrative examples, not actual TETRAVATE LMS data.

## 6.5 Example Course Completion Report

```http
GET /api/v1/analytics/reports/course-completion?courseId=course-uuid
```

Example response:

```json
{
  "success": true,
  "data": {
    "courseId": "course-uuid",
    "courseTitle": "Introduction to Python",
    "totalEnrolled": 100,
    "completed": 75,
    "inProgress": 20,
    "notStarted": 5,
    "completionRate": 75
  }
}
```

---

# 7. Main Workflows

## 7.1 Dashboard Loading Workflow

1. User opens the Analytics Dashboard.
2. Frontend requests dashboard information.
3. Backend authenticates the user.
4. Backend checks organization and reporting permissions.
5. Analytics Service retrieves relevant information.
6. Metrics Calculator calculates the required statistics.
7. Analytics Service prepares the response.
8. Frontend displays the dashboard.

## 7.2 Report Generation Workflow

1. User selects a report type.
2. User selects filters and date range.
3. Frontend sends the report request.
4. Backend validates the filters.
5. Backend checks the user's access permissions.
6. Repository retrieves the required records.
7. Report Service processes the data.
8. Results are returned to the frontend.
9. If CSV export is requested, Export Service generates the file.

---

# 8. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Users can only access analytics permitted by their roles. |
| BR-02 | Organization Admins can access analytics for their organization. |
| BR-03 | Instructors can access analytics for their authorized courses. |
| BR-04 | Cross-organization analytics access must be prevented. |
| BR-05 | Reports must respect selected date filters. |
| BR-06 | Completion rate must use the agreed completion definition. |
| BR-07 | Average scores must exclude invalid or ungraded results. |
| BR-08 | Empty datasets must return zero or an appropriate empty response, not calculation errors. |
| BR-09 | Exported reports must follow the same permissions as dashboard reports. |
| BR-10 | M13 must not modify operational records belonging to other modules. |

---

# 9. Error Handling

| Error Code | HTTP Status | Description |
|---|---|---|
| UNAUTHORIZED | 401 | User is not authenticated |
| FORBIDDEN | 403 | User lacks analytics permissions |
| INVALID_DATE_RANGE | 400 | Invalid date filters |
| INVALID_FILTER | 400 | Invalid report filters |
| REPORT_NOT_FOUND | 404 | Requested report is unavailable |
| EXPORT_FAILED | 500 | Report export failed |
| ANALYTICS_QUERY_FAILED | 500 | Analytics data retrieval failed |
| INTERNAL_SERVER_ERROR | 500 | Unexpected server error |

Example response:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_DATE_RANGE",
    "message": "The start date must be earlier than or equal to the end date."
  }
}
```

---

# 10. Testing Plan

| Test ID | Scenario | Expected Result |
|---|---|---|
| TC-01 | Organization Admin opens dashboard | Organization statistics displayed |
| TC-02 | Instructor opens authorized course analytics | Course statistics displayed |
| TC-03 | Instructor accesses unauthorized course analytics | Access denied |
| TC-04 | User accesses another organization's analytics | Access denied |
| TC-05 | Dashboard loads with no data | Empty state or zero values |
| TC-06 | Valid date range selected | Filtered statistics displayed |
| TC-07 | Invalid date range selected | Validation error |
| TC-08 | Course completion report requested | Correct completion data returned |
| TC-09 | Assessment performance report requested | Correct assessment statistics returned |
| TC-10 | CSV export requested | CSV file generated |
| TC-11 | User requests unauthorized export | Access denied |
| TC-12 | Average score calculated with ungraded results | Ungraded results excluded |
| TC-13 | Large report requested | Response completes within agreed performance target |

---

# 11. Definition of Done

M13 is considered implementation-complete when:

- [ ] Dashboard overview is implemented.
- [ ] Course analytics are implemented.
- [ ] Learner progress analytics are implemented.
- [ ] Assessment performance analytics are implemented.
- [ ] Date and course filters work.
- [ ] Organization-level data isolation is enforced.
- [ ] Instructor access restrictions are implemented.
- [ ] Report generation works.
- [ ] CSV export works.
- [ ] Metric calculations are verified.
- [ ] Empty dataset handling works.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] API documentation is available.
- [ ] Performance is tested against the agreed dataset size.

---

# 12. Pending Decisions

| No. | Decision | Current Proposal | Status |
|---|---|---|---|
| 1 | Instructor analytics access | Only assigned courses | Pending |
| 2 | Platform Admin analytics | Platform-wide reporting | Pending |
| 3 | Report export formats | CSV initially, PDF if required | Pending |
| 4 | Dashboard update method | On-demand initially | Pending |
| 5 | Active learner definition | Activity within a selected date range | Pending |
| 6 | Completion rate definition | Completed enrollments / eligible enrollments | Pending |
| 7 | Analytics data storage | Existing operational database initially | Proposed |
| 8 | Dashboard refresh frequency | On-demand initially | Proposed |

---

# Document Review and Approval

| Role | Responsibility | Approval |
|---|---|---|
| Product / Project Team | Validate metrics and requirements | Pending |
| Backend Developer | Review architecture and APIs | Pending |
| Frontend Developer | Review dashboard data requirements | Pending |
| QA Engineer | Review calculation and test scenarios | Pending |
| Technical Lead | Approve technical design | Pending |

---

**End of Document**

*TETRAVATE LMS – M13 Analytics & Reporting LLD*

*Version 1.0 – Draft pending team review and approval.*
