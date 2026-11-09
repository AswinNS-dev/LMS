# M12 — Personalized Learning & AI Assistant
## Low-Level Design (LLD)

**Project:** TETRAVATE LMS  
**Module ID:** M12  
**Module Name:** Personalized Learning & AI Assistant  
**Document Type:** Low-Level Design  
**Status:** Draft — Pending PRD Validation  
**Version:** 1.0

---

## Table of Contents

1. [Overview](#1-overview)
2. [Objectives](#2-objectives)
3. [Module Scope and Responsibilities](#3-module-scope-and-responsibilities)
4. [Technical Architecture](#4-technical-architecture)
5. [Component Design](#5-component-design)
6. [Database Design](#6-database-design)
7. [API Design](#7-api-design)
8. [Personalization Workflows](#8-personalization-workflows)
9. [AI Assistant Workflows](#9-ai-assistant-workflows)
10. [Recommendation Engine](#10-recommendation-engine)
11. [Security and Data Privacy](#11-security-and-data-privacy)
12. [Business Rules](#12-business-rules)
13. [Error Handling](#13-error-handling)
14. [Testing Plan](#14-testing-plan)
15. [Definition of Done](#15-definition-of-done)
16. [Pending Decisions](#16-pending-decisions)
17. [Review and Approval](#17-review-and-approval)

---

## 1. Overview

The Personalized Learning & AI Assistant module provides learners with an adaptive learning experience based on their learning activity, progress, performance, interests, and learning preferences.

The module analyzes available learning information and provides personalized recommendations, learning paths, explanations, study assistance, and contextual learning support.

It integrates with the LMS modules responsible for courses, content, enrollment, learning progress, assessments, evaluation, and centralized AI services.

The objective is to make learning more relevant to individual learners instead of providing the same learning experience to everyone.

### 1.1 Core Capabilities

- Personalized course and content recommendations.
- Adaptive learning paths.
- Learner preference management.
- Identification of learning gaps.
- AI-powered learning assistance.
- Context-aware question answering.
- Personalized study suggestions.
- Learning activity-based recommendations.
- Recommendation feedback and improvement.

## 2. Objectives

1. Deliver personalized learning recommendations.
2. Adapt learning suggestions based on learner progress.
3. Identify knowledge gaps using assessment and performance data.
4. Provide an AI assistant for learning-related queries.
5. Suggest relevant courses, lessons, and learning materials.
6. Improve learner engagement and course completion.
7. Maintain personalized learning history.
8. Provide recommendations based on authorized LMS data.

## 3. Module Scope and Responsibilities

### 3.1 In Scope

| Feature | Description |
|---|---|
| Learner preferences | Store learning interests and preferences |
| Personalized recommendations | Recommend courses and learning materials |
| Adaptive learning paths | Suggest an appropriate learning sequence |
| Learning gap identification | Identify topics requiring improvement |
| AI learning assistant | Answer learner questions |
| Contextual assistance | Provide answers based on relevant learning content |
| Study suggestions | Recommend topics and activities |
| Feedback collection | Collect recommendation feedback |
| Personalization history | Maintain recommendation history |

### 3.2 Out of Scope

| Responsibility | Owning Module |
|---|---|
| Course creation and management | M05 |
| Learning content creation and storage | M06 |
| Enrollment processing | M07 |
| Learning activity and completion tracking | M08 |
| Assessment creation | M09 |
| Grading and evaluation | M10 |
| AI providers, models and API gateway | M11 |
| User account management | M04 |
| Authentication and authorization | M03 |

### 3.3 Module Boundary

M12 consumes information from other modules and uses M11 for AI processing.

M12 must not directly integrate with external AI providers. All AI requests must pass through the centralized M11 AI Management module.

M12 owns personalization logic, recommendations, learner-specific learning paths, and assistant conversation management.

## 4. Technical Architecture

### 4.1 Proposed Architecture

The following architecture is a proposed design and must be validated against the final technology stack.

```mermaid
flowchart TD
    A[Learner / LMS Frontend] --> B[M12 API Layer]

    B --> C[Personalization Service]
    B --> D[AI Assistant Service]
    B --> E[Learning Path Service]
    B --> F[Recommendation Service]

    C --> G[Learning Data Aggregator]
    D --> H[Context Retrieval Service]
    E --> G
    F --> G

    G --> I[M08 Progress]
    G --> J[M10 Evaluation]
    G --> K[M05 Courses]
    G --> L[M06 Content]

    H --> L
    H --> M[Content Search / Retrieval]

    D --> N[M11 AI Management]
    F --> N
    E --> N

    C --> O[(PostgreSQL)]
    D --> O
    E --> O
    F --> O
```

### 4.2 Proposed Technology Stack

| Layer | Proposed Technology | Purpose |
|---|---|---|
| Frontend | React / Next.js | Learner interface |
| Backend | Node.js / Express | API development |
| Database | PostgreSQL | Personalization data |
| Cache | Redis | Frequently accessed recommendations |
| Queue | BullMQ | Background recommendation processing |
| AI Integration | M11 API | AI-powered assistance |
| Search | PostgreSQL Full-Text Search or vector search | Relevant content retrieval |
| Storage | S3-compatible storage | Optional generated learning resources |

These technologies are proposed, not confirmed project decisions.

## 5. Component Design

### 5.1 Personalization Service

Responsible for maintaining learner preferences and calculating personalization inputs.

Responsibilities:

- Retrieve learner preferences.
- Analyze learner activity summaries.
- Identify learning interests.
- Determine personalization settings.
- Maintain learner-specific configuration.

### 5.2 Recommendation Service

Responsible for generating personalized recommendations.

Responsibilities:

- Recommend courses.
- Recommend lessons and topics.
- Identify relevant learning materials.
- Rank recommendations.
- Track recommendation interactions.
- Process learner feedback.

### 5.3 Learning Path Service

Responsible for creating and maintaining adaptive learning paths.

Responsibilities:

- Generate recommended learning sequences.
- Identify prerequisite topics.
- Suggest the next learning activity.
- Adjust suggestions based on learner progress.
- Maintain learning path status.

### 5.4 AI Assistant Service

Responsible for managing the learner-facing AI assistant.

Responsibilities:

- Receive learner questions.
- Maintain conversation sessions.
- Retrieve relevant learning context.
- Submit AI requests to M11.
- Return normalized responses.
- Maintain conversation history according to retention policy.

### 5.5 Context Retrieval Service

Responsible for finding relevant learning material before an AI response is generated.

Responsibilities:

- Search authorized course content.
- Retrieve relevant lessons.
- Retrieve relevant learning resources.
- Build contextual information.
- Enforce course and content access restrictions.

### 5.6 Learning Data Aggregator

Collects relevant information from other LMS modules.

| Source Module | Data Used |
|---|---|
| M05 | Course details, categories, prerequisites |
| M06 | Lessons, topics, content metadata |
| M07 | Enrollment status |
| M08 | Learning progress and activity |
| M09 | Assessment attempts and results |
| M10 | Evaluation outcomes and performance |
| M11 | AI processing and normalized responses |

The aggregator should use authorized APIs or internal service communication rather than accessing another module's database directly.

## 6. Database Design

### 6.1 Proposed Tables

| Table | Purpose |
|---|---|
| `learner_preferences` | Learner learning preferences |
| `learner_interests` | Learner interest categories |
| `personalization_profiles` | Consolidated learner personalization information |
| `learning_recommendations` | Generated recommendations |
| `recommendation_feedback` | Learner feedback |
| `learning_paths` | Personalized learning paths |
| `learning_path_items` | Individual learning path activities |
| `assistant_sessions` | AI assistant conversation sessions |
| `assistant_messages` | Conversation messages |
| `learner_learning_insights` | Identified learning gaps and insights |

### 6.2 learner_preferences

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Reference to M04 user |
| preferred_learning_style | VARCHAR | Preferred learning approach |
| preferred_difficulty | VARCHAR | Preferred difficulty |
| preferred_content_type | VARCHAR | Preferred content format |
| preferred_language | VARCHAR | Preferred language |
| study_goal | TEXT | Learner's study goal |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last updated timestamp |

### 6.3 learner_interests

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| interest_category | VARCHAR | Interest category |
| interest_level | DECIMAL | Interest score |
| created_at | TIMESTAMP | Creation timestamp |

### 6.4 personalization_profiles

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| organization_id | UUID | Tenant reference |
| learning_level | VARCHAR | Current estimated learning level |
| learning_pace | VARCHAR | Estimated learning pace |
| strengths | JSONB | Identified strengths |
| improvement_areas | JSONB | Areas requiring improvement |
| last_analyzed_at | TIMESTAMP | Last analysis timestamp |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last updated timestamp |

### 6.5 learning_recommendations

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| organization_id | UUID | Tenant reference |
| recommendation_type | VARCHAR | Course, lesson, topic, resource |
| target_id | UUID | Recommended entity ID |
| recommendation_reason | TEXT | Explanation for recommendation |
| relevance_score | DECIMAL | Ranking score |
| status | VARCHAR | Active, viewed, dismissed, completed, expired |
| generated_at | TIMESTAMP | Generation timestamp |
| expires_at | TIMESTAMP | Expiration timestamp |

### 6.6 recommendation_feedback

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| recommendation_id | UUID | Recommendation reference |
| user_id | UUID | Learner reference |
| feedback_type | VARCHAR | Helpful, not helpful, dismissed |
| feedback_comment | TEXT | Optional feedback |
| created_at | TIMESTAMP | Feedback timestamp |

### 6.7 learning_paths

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| organization_id | UUID | Tenant reference |
| title | VARCHAR | Learning path title |
| description | TEXT | Learning path description |
| generation_type | VARCHAR | AI-generated or rule-based |
| status | VARCHAR | Draft, active, completed, archived |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last updated timestamp |

### 6.8 learning_path_items

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| learning_path_id | UUID | Parent learning path |
| target_type | VARCHAR | Course, lesson, topic, assessment |
| target_id | UUID | Target entity reference |
| sequence_order | INTEGER | Activity order |
| completion_status | VARCHAR | Pending, in progress, completed |
| created_at | TIMESTAMP | Creation timestamp |

### 6.9 assistant_sessions

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| organization_id | UUID | Tenant reference |
| title | VARCHAR | Conversation title |
| context_type | VARCHAR | General, course, lesson, assessment |
| context_id | UUID | Optional context reference |
| status | VARCHAR | Active, archived |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last activity timestamp |

### 6.10 assistant_messages

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| session_id | UUID | Assistant session reference |
| sender_type | VARCHAR | User or assistant |
| message_content | TEXT | Message content |
| response_status | VARCHAR | Pending, completed, failed |
| ai_request_id | UUID | M11 request reference |
| created_at | TIMESTAMP | Message timestamp |

### 6.11 learner_learning_insights

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Primary key |
| user_id | UUID | Learner reference |
| organization_id | UUID | Tenant reference |
| topic_id | UUID | Related topic |
| insight_type | VARCHAR | Strength, weakness, learning gap |
| confidence_score | DECIMAL | Confidence value |
| description | TEXT | Insight explanation |
| generated_at | TIMESTAMP | Generation timestamp |

### 6.12 Database Relationships

```mermaid
erDiagram
    LEARNER_PREFERENCES ||--o{ LEARNER_INTERESTS : contains
    PERSONALIZATION_PROFILES ||--o{ LEARNING_RECOMMENDATIONS : informs
    LEARNING_RECOMMENDATIONS ||--o{ RECOMMENDATION_FEEDBACK : receives
    LEARNING_PATHS ||--o{ LEARNING_PATH_ITEMS : contains
    ASSISTANT_SESSIONS ||--o{ ASSISTANT_MESSAGES : contains
    LEARNER_LEARNING_INSIGHTS }o--|| PERSONALIZATION_PROFILES : informs
```

**Database design notes:**

- `user_id` references M04 user records.
- `organization_id` references the tenant context managed by M02.
- Course, lesson, topic, and assessment IDs are references to their owning modules, not duplicate records.
- Use UUID identifiers and appropriate indexes.
- Add tenant-aware indexes for organization and user lookups.
- Apply retention policies to assistant conversations and learning insights.
- Avoid storing sensitive AI prompt information unnecessarily.
- Exact foreign-key enforcement across module databases depends on the final deployment architecture.

## 7. API Design

Base path: `/api/v1/personalization`

### 7.1 Learner Preferences

| Method | Endpoint | Description |
|---|---|---|
| GET | `/preferences` | Retrieve preferences |
| PUT | `/preferences` | Update preferences |
| GET | `/profile` | Retrieve personalization profile |

### 7.2 Recommendations

| Method | Endpoint | Description |
|---|---|---|
| GET | `/recommendations` | Get personalized recommendations |
| POST | `/recommendations/generate` | Request recommendation generation |
| GET | `/recommendations/:id` | Get recommendation details |
| POST | `/recommendations/:id/feedback` | Submit recommendation feedback |
| POST | `/recommendations/:id/dismiss` | Dismiss recommendation |

### 7.3 Learning Paths

| Method | Endpoint | Description |
|---|---|---|
| POST | `/learning-paths/generate` | Generate a learning path |
| GET | `/learning-paths` | List learner learning paths |
| GET | `/learning-paths/:id` | Get learning path details |
| PATCH | `/learning-paths/:id` | Update learning path |
| POST | `/learning-paths/:id/recalculate` | Recalculate learning path |
| POST | `/learning-paths/:id/archive` | Archive learning path |

### 7.4 AI Assistant

| Method | Endpoint | Description |
|---|---|---|
| POST | `/assistant/sessions` | Create conversation |
| GET | `/assistant/sessions` | List conversations |
| GET | `/assistant/sessions/:id` | Retrieve conversation |
| POST | `/assistant/sessions/:id/messages` | Send learner message |
| PATCH | `/assistant/sessions/:id` | Update session |
| POST | `/assistant/sessions/:id/archive` | Archive conversation |

### 7.5 Learning Insights

| Method | Endpoint | Description |
|---|---|---|
| GET | `/insights` | Retrieve learning insights |
| GET | `/insights/gaps` | Retrieve learning gaps |
| POST | `/insights/refresh` | Request insight recalculation |

### 7.6 Example: Get Recommendations

**Request**

```http
GET /api/v1/personalization/recommendations
Authorization: Bearer <access_token>
```

**Response**

```json
{
  "success": true,
  "data": [
    {
      "id": "recommendation-uuid",
      "recommendation_type": "course",
      "target_id": "course-uuid",
      "title": "Introduction to Database Management",
      "recommendation_reason": "Recommended based on your learning interests",
      "relevance_score": 0.92,
      "status": "active"
    }
  ]
}
```

### 7.7 Example: Send AI Assistant Message

**Request**

```http
POST /api/v1/personalization/assistant/sessions/session-uuid/messages
Authorization: Bearer <access_token>
Content-Type: application/json
```

```json
{
  "message": "Explain database normalization with an example.",
  "context": {
    "type": "course",
    "id": "course-uuid"
  }
}
```

**Response**

```json
{
  "success": true,
  "data": {
    "message_id": "message-uuid",
    "session_id": "session-uuid",
    "response": "Database normalization is a process...",
    "sources": [
      {
        "content_id": "lesson-uuid",
        "title": "Database Normalization"
      }
    ],
    "status": "completed"
  }
}
```

The response above is illustrative. Actual AI output and source metadata will depend on M11 capabilities and the content retrieval implementation.

## 8. Personalization Workflows

### 8.1 Learner Profile Generation

```mermaid
flowchart TD
    A[Start] --> B[Collect Learner Preferences]
    B --> C[Retrieve Learning Activity]
    C --> D[Retrieve Assessment Performance]
    D --> E[Analyze Learning Patterns]
    E --> F[Generate Personalization Profile]
    F --> G[Store Profile]
    G --> H[End]
```

**Workflow:**

1. Learner preferences are retrieved.
2. Learning progress is collected from M08.
3. Evaluation information is collected from M10.
4. Course and content information is collected from M05 and M06.
5. Personalization rules analyze the available data.
6. A learner profile is generated.
7. The profile is stored and updated when new relevant information becomes available.

### 8.2 Recommendation Generation

```mermaid
flowchart TD
    A[Start] --> B[Retrieve Learner Profile]
    B --> C[Retrieve Available Courses and Content]
    C --> D[Analyze Progress and Performance]
    D --> E[Calculate Relevance]
    E --> F[Rank Recommendations]
    F --> G[Store Recommendations]
    G --> H[Display to Learner]
```

### 8.3 Adaptive Learning Path

```mermaid
flowchart TD
    A[Start] --> B[Retrieve Current Learning Path]
    B --> C[Check Learning Progress]
    C --> D{Learning Gap Identified?}
    D -->|Yes| E[Suggest Supporting Content]
    D -->|No| F[Suggest Next Learning Activity]
    E --> G[Update Learning Path]
    F --> G
    G --> H[Display Updated Path]
```

Learning path changes should not automatically modify enrollment or assessment records. Those actions remain with their respective owning modules.

## 9. AI Assistant Workflows

### 9.1 Context-Aware Question Answering

```mermaid
sequenceDiagram
    participant U as Learner
    participant A as M12 Assistant
    participant R as Context Retrieval
    participant C as M06 Content
    participant AI as M11 AI Management
    participant DB as M12 Database

    U->>A: Submit question
    A->>DB: Create pending message
    A->>R: Request relevant context
    R->>C: Search authorized content
    C-->>R: Return relevant content
    R-->>A: Return context
    A->>AI: Submit prompt and context
    AI-->>A: Return normalized AI response
    A->>DB: Save assistant response
    A-->>U: Display response
```

### 9.2 Processing Steps

1. Authenticate the learner using M03.
2. Validate learner and organization access.
3. Validate the requested assistant session.
4. Store the incoming message.
5. Retrieve relevant learning content.
6. Apply context and prompt construction rules.
7. Submit the request to M11.
8. Receive the normalized AI response.
9. Store the response and AI request reference.
10. Return the response to the learner.

### 9.3 Context Handling

The assistant can operate in different contexts:

| Context | Description |
|---|---|
| General | General learning-related questions |
| Course | Questions related to a specific course |
| Lesson | Questions related to a particular lesson |
| Topic | Questions related to a learning topic |
| Assessment | Conceptual clarification, subject to assessment restrictions |

The assistant must not disclose restricted assessment answers, grading information, or inaccessible course content.

## 10. Recommendation Engine

### 10.1 Recommendation Inputs

| Input | Source |
|---|---|
| Learner interests | M12 |
| Learning preferences | M12 |
| Course metadata | M05 |
| Content metadata | M06 |
| Enrollment status | M07 |
| Learning progress | M08 |
| Assessment performance | M10 |
| Evaluation outcomes | M10 |

### 10.2 Proposed Recommendation Factors

The recommendation engine can use a weighted scoring model.

\[
R = (I \times W_1) + (P \times W_2) + (S \times W_3) + (C \times W_4)
\]

Where:

- \(I\) = Interest relevance.
- \(P\) = Performance relevance.
- \(S\) = Skill-gap relevance.
- \(C\) = Content relevance.
- \(W_1, W_2, W_3, W_4\) = Configurable weights.

The weights must be configurable and validated through testing. The formula is a proposed initial approach, not a confirmed business requirement.

### 10.3 Recommendation Filtering

Before displaying recommendations:

- Exclude unavailable or unpublished content.
- Exclude content the learner cannot access.
- Avoid recommending already completed content unless revision is appropriate.
- Avoid recommending already enrolled courses unless the recommendation has a meaningful purpose.
- Respect organization-level content restrictions.
- Remove expired recommendations.
- Avoid duplicate active recommendations.

### 10.4 Feedback Processing

Learner feedback can be used to improve recommendation relevance.

Examples:

- Helpful: Positive feedback.
- Not helpful: Negative feedback.
- Dismissed: Learner does not want the recommendation.
- Completed: Learner completed the recommended activity.

Feedback should be considered alongside actual learning behavior rather than treated as the only indicator of recommendation quality.

## 11. Security and Data Privacy

### 11.1 Authentication and Authorization

- Use M03 authentication middleware.
- Validate all learner requests.
- Enforce user-level access restrictions.
- Validate organization membership.
- Restrict assistant session access to its owner or authorized administrators.
- Do not trust client-supplied `user_id` or `organization_id` as authorization proof.

### 11.2 AI Data Protection

- Send only the minimum required learner data to M11.
- Do not send passwords, authentication tokens, or unnecessary personal data.
- Restrict context retrieval to content the learner can access.
- Avoid exposing internal prompts or system instructions.
- Apply input validation and prompt-injection defenses.
- Do not allow retrieved content to override system-level instructions.
- Apply configured retention and deletion policies to conversation history.

### 11.3 Tenant Isolation

Every learner-specific record must be scoped to the appropriate organization and authenticated user context.

### 11.4 Conversation Privacy

- Learners must only access their own conversations by default.
- Administrative access must follow explicit permissions.
- Conversation exports and deletion must follow retention policy.
- Sensitive data should not be unnecessarily included in AI request logs.

## 12. Business Rules

1. Every personalization profile must belong to a valid learner.
2. Recommendations must respect the learner's organization and access permissions.
3. Recommendations must be based on available and valid LMS information.
4. Learning paths must not contain inaccessible content.
5. Learning path changes must not automatically alter enrollment records.
6. AI assistant requests must pass through M11.
7. Assistant conversations must be associated with a valid learner.
8. Assistant context must be validated before retrieval.
9. Learners must not access another learner's conversation.
10. Recommendations must support feedback and dismissal.
11. Personalization must work even when optional learner preferences are unavailable.
12. AI-generated recommendations must not be treated as guaranteed educational outcomes.
13. AI responses should identify relevant source material where available.
14. The system must provide a fallback when AI services are unavailable.

## 13. Error Handling

| Error | HTTP Status | Description |
|---|---:|---|
| UNAUTHORIZED | 401 | Authentication required |
| FORBIDDEN | 403 | Insufficient permissions |
| USER_NOT_FOUND | 404 | Learner does not exist |
| SESSION_NOT_FOUND | 404 | Assistant session not found |
| INVALID_CONTEXT | 400 | Invalid learning context |
| INVALID_PREFERENCES | 400 | Invalid preference data |
| RECOMMENDATION_FAILED | 500 | Recommendation generation failed |
| LEARNING_PATH_FAILED | 500 | Learning path generation failed |
| AI_SERVICE_UNAVAILABLE | 503 | M11 unavailable |
| RATE_LIMIT_EXCEEDED | 429 | Request limit exceeded |
| CONTENT_ACCESS_DENIED | 403 | Learner cannot access requested content |

### 13.1 Failure Handling

- Retry transient service failures using controlled retry policies.
- Avoid duplicate message processing using idempotency keys where applicable.
- Preserve the original learner message if AI processing fails.
- Mark failed assistant messages with an appropriate status.
- Return meaningful error messages without exposing internal infrastructure details.
- Log correlation IDs for debugging.
- Do not repeatedly retry requests that may already have incurred an AI provider charge without checking request status.

## 14. Testing Plan

### 14.1 Unit Testing

- Learner preference validation.
- Recommendation scoring.
- Recommendation filtering.
- Learning path sequence generation.
- Learning gap identification.
- Assistant message validation.
- Context validation.
- Feedback processing.

### 14.2 Integration Testing

- M12 and M05 integration.
- M12 and M06 integration.
- M12 and M07 integration.
- M12 and M08 integration.
- M12 and M10 integration.
- M12 and M11 integration.
- Authentication and tenant access validation.

### 14.3 Security Testing

- Unauthorized conversation access.
- Cross-tenant data access.
- Invalid learner context.
- Prompt injection.
- Content access restriction bypass.
- Sensitive data leakage.
- Rate-limit enforcement.

### 14.4 Functional Testing

| Test Case | Expected Result |
|---|---|
| Learner updates preferences | Preferences saved |
| Learner opens recommendations | Relevant recommendations displayed |
| Learner dismisses recommendation | Recommendation marked dismissed |
| Learner generates learning path | Learning path created |
| Learner completes a learning activity | Path can be recalculated |
| Learner asks an AI question | Assistant returns a response |
| AI service becomes unavailable | Graceful error or fallback |
| Learner accesses another user's session | Access denied |
| Learner requests inaccessible content | Access denied |

## 15. Definition of Done

- [ ] Personalization database schema implemented.
- [ ] Learner preference APIs implemented.
- [ ] Personalization profile generation implemented.
- [ ] Recommendation engine implemented.
- [ ] Recommendation feedback implemented.
- [ ] Learning path generation implemented.
- [ ] Adaptive learning path updates implemented.
- [ ] AI assistant session management implemented.
- [ ] Context retrieval implemented.
- [ ] M11 integration completed.
- [ ] M05, M06, M07, M08 and M10 integrations validated.
- [ ] Tenant isolation validated.
- [ ] Authentication and authorization validated.
- [ ] Error handling implemented.
- [ ] Unit tests completed.
- [ ] Integration tests completed.
- [ ] Security tests completed.
- [ ] API documentation completed.
- [ ] Code reviewed and approved.

## 16. Pending Decisions

The following items require PRD and stakeholder confirmation before implementation.

| No. | Decision | Options / Clarification Required |
|---|---|---|
| 1 | Personalization method | Rule-based, AI-based, hybrid |
| 2 | Recommendation scope | Courses, lessons, topics, resources |
| 3 | Learning path generation | AI-generated, predefined, hybrid |
| 4 | Learning preference fields | Confirm supported preferences |
| 5 | Learner data inputs | Confirm available M08 and M10 data |
| 6 | Recommendation refresh | Real-time, scheduled, event-driven |
| 7 | AI assistant scope | General LMS help or course-specific assistance |
| 8 | Assistant conversation retention | Retention duration and deletion policy |
| 9 | Context retrieval | Full-text search, vector search, hybrid |
| 10 | AI provider | Managed through M11 |
| 11 | Assistant streaming | Streaming or standard responses |
| 12 | Learning gap calculation | Thresholds and scoring rules |
| 13 | Recommendation feedback | Supported feedback types |
| 14 | Admin visibility | Whether administrators can view learner insights |
| 15 | Personalization controls | Learner opt-in and opt-out |
| 16 | Languages | Supported assistant and content languages |
| 17 | Background processing | Queue-based or synchronous |
| 18 | Generated content | Whether assistant-generated study materials are retained |

## 17. Review and Approval

| Role | Responsibility | Status |
|---|---|---|
| Backend Developer | API and service implementation | Pending |
| Frontend Developer | Learner interface integration | Pending |
| Database Developer | Schema and query validation | Pending |
| AI Developer | M11 integration and personalization logic | Pending |
| QA Engineer | Functional and integration testing | Pending |
| Technical Lead | Architecture review | Pending |
| Product Owner | PRD and business rule validation | Pending |

---

**End of Document**

**Important:** This LLD represents a proposed technical design for M12. Final implementation must be aligned with the approved PRD, actual module contracts, and confirmed technology stack.
