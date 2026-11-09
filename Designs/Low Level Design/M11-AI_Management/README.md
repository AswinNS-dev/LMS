# M11 — AI Management
## Low-Level Design (LLD)

**Project:** TETRAVATE Learning Management System (LMS)  
**Module ID:** M11  
**Module Name:** AI Management  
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
8. [AI Processing Workflows](#8-ai-processing-workflows)
9. [AI Provider Integration](#9-ai-provider-integration)
10. [Security and Governance](#10-security-and-governance)
11. [Business Rules](#11-business-rules)
12. [Error Handling](#12-error-handling)
13. [Testing Plan](#13-testing-plan)
14. [Definition of Done](#14-definition-of-done)
15. [Pending Decisions](#15-pending-decisions)
16. [Review and Approval](#16-review-and-approval)

---

# 1. Overview

The AI Management module manages the AI infrastructure, integrations, configurations, and processing services used throughout the TETRAVATE LMS.

It provides a centralized layer through which LMS modules can access AI capabilities without directly integrating with individual AI providers.

The module manages AI providers, models, API configurations, prompts, usage limits, request tracking, and AI processing operations.

### 1.1 Purpose

- Integrate external AI providers.
- Manage AI model configurations.
- Centralize AI API communication.
- Manage prompts and prompt templates.
- Track AI usage and token consumption.
- Manage AI request history.
- Configure model selection and fallback mechanisms.
- Monitor AI service availability.
- Control AI usage limits and cost.
- Provide AI capabilities to other LMS modules through standardized interfaces.

### 1.2 High-Level Concept

Instead of allowing every LMS module to communicate directly with an external AI provider, M11 acts as the centralized AI gateway.

For example:

When M06 — Learning Content Management requires AI-generated learning content, it sends a request to M11. M11 validates the request, selects the configured AI provider and model, processes the request, records usage, and returns the generated output.

This approach reduces duplicate integrations and provides centralized control over AI usage and cost.

---

# 2. Objectives

The primary objectives of M11 are:

1. Centralize AI provider integrations.
2. Support multiple AI providers and models.
3. Manage AI configurations.
4. Provide reusable AI processing services.
5. Manage prompt templates and versions.
6. Track AI requests and responses.
7. Monitor token usage and estimated cost.
8. Implement request limits and quotas.
9. Support provider fallback mechanisms.
10. Manage AI service availability.
11. Protect API credentials and sensitive data.
12. Provide a consistent interface to other LMS modules.

---

# 3. Module Scope and Responsibilities

### 3.1 Responsibilities

| Functionality | Description |
|---|---|
| AI Provider Management | Configure and manage external AI providers |
| Model Management | Configure available AI models |
| AI Gateway | Centralized communication with AI providers |
| Prompt Management | Store and manage prompt templates |
| Prompt Versioning | Maintain prompt versions |
| Request Management | Process incoming AI requests |
| Response Management | Normalize provider responses |
| Usage Tracking | Track tokens, requests, and model usage |
| Cost Monitoring | Estimate AI processing costs |
| Quota Management | Apply usage limits |
| Provider Fallback | Switch to another configured provider when permitted |
| AI Logs | Record request status and operational metadata |
| Health Monitoring | Monitor provider availability |

### 3.2 Supported AI Capabilities

The AI Management module may support the following capabilities through configured providers.

| AI Capability | Description | Consuming Module |
|---|---|---|
| Text Generation | Generate textual content | M06 |
| Content Summarization | Summarize learning materials | M06 |
| Question Generation | Generate assessment questions | M09 |
| Text Classification | Classify submitted content | Other approved modules |
| Translation | Translate learning materials | M06 |
| Embedding Generation | Generate vector representations | M12 or other approved modules |
| Conversational Generation | Generate responses for AI assistants | M12 |

The actual capabilities available depend on the configured provider and model.

### 3.3 Module Ownership

| Module | Responsibility |
|---|---|
| M01 — Platform Administration | Platform-wide configuration and administration |
| M05 — Course Management | Course creation and management |
| M06 — Learning Content Management | Learning content and AI-generated content workflows |
| M09 — Assessment Management | Assessment creation and question management |
| M10 — Evaluation & Grading | Evaluation and grading |
| M11 — AI Management | AI infrastructure, provider integration, configuration, and usage tracking |
| M12 — Personalized Learning & AI Assistant | Learner personalization and AI assistant experiences |

### 3.4 Out of Scope

M11 does not own:

- Course structures and course content.
- Assessment creation and assessment lifecycle.
- Student evaluation and grading decisions.
- Learner-specific personalization logic.
- AI assistant conversation interfaces.
- Learning progress management.

These responsibilities belong to their respective modules.

**Important distinction:** M11 provides AI infrastructure and processing capabilities. The consuming module owns the business workflow and decides how the AI output is used.

---

# 4. Technical Architecture

### 4.1 Proposed Technology Stack

| Layer | Proposed Technology | Purpose |
|---|---|---|
| Frontend | React.js | AI configuration and monitoring interfaces |
| Backend | Node.js with Express.js | AI management APIs |
| Database | PostgreSQL | Providers, models, prompts, usage, and request records |
| AI Provider | OpenAI API | Text generation and other supported AI capabilities |
| AI Provider | Google Gemini API | Text generation and other supported AI capabilities |
| AI Provider | Other compatible providers | Additional model integrations |
| Queue | Redis + BullMQ | Background AI processing |
| File Storage | S3-compatible storage | Temporary or persistent input/output files where required |
| Logging | Application Logger | AI operation and error logging |
| Monitoring | Metrics and monitoring service | Availability, latency, and usage monitoring |

*The technologies listed are proposed options, not confirmed implementation choices.*

### 4.2 Architecture Diagram

```mermaid id="j5s0qp"
flowchart TD
    A[LMS Modules] --> B[AI Management API]
    B --> C[Authentication and Authorization - M03]
    C --> D[AI Request Validator]
    D --> E[AI Gateway]

    E --> F[Provider Selection Service]
    F --> G[OpenAI Adapter]
    F --> H[Gemini Adapter]
    F --> I[Other Provider Adapters]

    G --> J[External AI Provider]
    H --> K[External AI Provider]
    I --> L[External AI Provider]

    E --> M[Prompt Management]
    E --> N[Usage and Cost Tracking]
    E --> O[Request Logging]

    M --> P[(PostgreSQL)]
    N --> P
    O --> P

    E --> Q[Queue - Redis / BullMQ]
    Q --> R[AI Background Worker]
    R --> F

    E --> S[Response Normalizer]
    S --> A
```

### 4.3 AI Gateway Architecture

The AI Gateway acts as the single entry point for AI-related requests from internal LMS modules.

Its responsibilities include:

1. Receive AI requests from authorized modules.
2. Validate request parameters.
3. Identify the required AI capability.
4. Retrieve the appropriate prompt template.
5. Select a provider and model.
6. Apply usage limits.
7. Send the request to the selected provider.
8. Normalize the provider response.
9. Record token usage and estimated cost.
10. Return the result to the consuming module.

### 4.4 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── ai-management/
│       │
│       ├── controllers/
│       │   ├── ai.controller.js
│       │   ├── provider.controller.js
│       │   ├── model.controller.js
│       │   ├── prompt.controller.js
│       │   └── usage.controller.js
│       │
│       ├── services/
│       │   ├── ai-gateway.service.js
│       │   ├── provider.service.js
│       │   ├── model-selection.service.js
│       │   ├── prompt.service.js
│       │   ├── usage.service.js
│       │   ├── cost.service.js
│       │   ├── quota.service.js
│       │   └── fallback.service.js
│       │
│       ├── providers/
│       │   ├── provider.interface.js
│       │   ├── openai.adapter.js
│       │   ├── gemini.adapter.js
│       │   └── other.adapter.js
│       │
│       ├── workers/
│       │   └── ai-request.worker.js
│       │
│       ├── repositories/
│       │   ├── provider.repository.js
│       │   ├── model.repository.js
│       │   ├── prompt.repository.js
│       │   ├── request.repository.js
│       │   └── usage.repository.js
│       │
│       ├── middleware/
│       │   ├── ai-auth.middleware.js
│       │   ├── ai-quota.middleware.js
│       │   └── ai-validation.middleware.js
│       │
│       ├── validators/
│       │   ├── ai-request.validator.js
│       │   ├── provider.validator.js
│       │   └── prompt.validator.js
│       │
│       └── routes/
│           ├── ai.routes.js
│           ├── provider.routes.js
│           ├── model.routes.js
│           ├── prompt.routes.js
│           └── usage.routes.js
│
└── shared/
    ├── database/
    ├── queue/
    ├── logging/
    └── security/
```

---

# 5. Component Design

### 5.1 Main Components

| Component | Responsibility |
|---|---|
| AI Controller | Receives AI processing requests |
| AI Gateway Service | Coordinates AI processing |
| Provider Service | Manages configured AI providers |
| Model Selection Service | Selects an appropriate model |
| Provider Adapter | Communicates with a specific AI provider |
| Prompt Service | Retrieves and manages prompt templates |
| Usage Service | Tracks AI request usage |
| Cost Service | Estimates request costs |
| Quota Service | Enforces AI usage limits |
| Fallback Service | Selects an alternative provider when permitted |
| Response Normalizer | Converts provider-specific responses into a common format |
| AI Worker | Processes background AI jobs |

### 5.2 Provider Adapter Pattern

Each external provider should be integrated through a separate adapter.

This prevents provider-specific implementation details from spreading across the application.

A common interface may look like:

```javascript
class AIProvider {
    async generateText(request) {
        throw new Error("Not implemented");
    }

    async generateEmbedding(request) {
        throw new Error("Not implemented");
    }

    async checkHealth() {
        throw new Error("Not implemented");
    }
}
```

Each provider adapter implements the operations supported by that provider.

For example:

- `OpenAIAdapter`
- `GeminiAdapter`
- `OtherProviderAdapter`

The gateway communicates with the common interface rather than directly calling provider-specific SDK methods.

### 5.3 Response Normalization

Different providers return different response structures.

M11 should convert provider responses into a common internal format.

Example:

```json
{
  "success": true,
  "requestId": "ai-request-uuid",
  "provider": "openai",
  "model": "configured-model",
  "output": {
    "text": "Generated AI response"
  },
  "usage": {
    "inputTokens": 500,
    "outputTokens": 300,
    "totalTokens": 800
  }
}
```

Provider-specific response fields should be retained only when required and safe to store.

### 5.4 Model Selection

The Model Selection Service chooses a model according to:

- Requested capability.
- Configured provider availability.
- Model capabilities.
- Organization-level configuration.
- Usage limits.
- Cost constraints.
- Model performance requirements.
- Fallback policy.

A consuming module should not need to know provider-specific API details.

---

# 6. Database Design

M11 maintains AI configuration, prompt templates, request history, and usage information.

### 6.1 Proposed Database Tables

| Table | Purpose |
|---|---|
| `ai_providers` | Stores AI provider configurations |
| `ai_models` | Stores available AI models |
| `ai_prompt_templates` | Stores reusable prompt templates |
| `ai_prompt_versions` | Maintains prompt versions |
| `ai_requests` | Tracks AI processing requests |
| `ai_usage_records` | Stores token usage and cost information |
| `ai_usage_limits` | Stores configured AI quotas |
| `ai_provider_health` | Tracks provider health information |

### 6.2 Table: ai_providers

Stores external AI provider information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Unique provider ID |
| name | VARCHAR(100) | NOT NULL | Provider name |
| code | VARCHAR(100) | UNIQUE | Provider identifier |
| base_url | TEXT | Nullable | Provider API endpoint |
| credential_reference | TEXT | Nullable | Reference to secret storage |
| status | VARCHAR(30) | NOT NULL | Active, Inactive, Error |
| configuration | JSONB | Nullable | Non-secret provider configuration |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

**Security requirement:** API keys must not be stored as plain text in the database. `credential_reference` should point to a secure secret manager or encrypted credential store.

### 6.3 Table: ai_models

Stores the AI models available through configured providers.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Model ID |
| provider_id | UUID | FK | Related provider |
| model_name | VARCHAR(150) | NOT NULL | Model identifier |
| display_name | VARCHAR(150) | NOT NULL | Display name |
| capability | VARCHAR(100) | NOT NULL | Text generation, embedding, etc. |
| input_price_per_million | NUMERIC(14,8) | Nullable | Input token price |
| output_price_per_million | NUMERIC(14,8) | Nullable | Output token price |
| context_window | INTEGER | Nullable | Supported context size |
| is_enabled | BOOLEAN | DEFAULT TRUE | Model availability |
| configuration | JSONB | Nullable | Model-specific settings |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

Pricing should be versioned or snapshotted for accurate historical cost reporting when provider prices change.

### 6.4 Table: ai_prompt_templates

Stores reusable AI prompt templates.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Prompt ID |
| name | VARCHAR(150) | NOT NULL | Prompt name |
| code | VARCHAR(150) | UNIQUE | Prompt identifier |
| description | TEXT | Nullable | Prompt purpose |
| module | VARCHAR(100) | NOT NULL | Consuming module |
| capability | VARCHAR(100) | NOT NULL | AI capability |
| status | VARCHAR(30) | NOT NULL | Active, Inactive |
| created_by | UUID | Nullable | Creator |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update timestamp |

### 6.5 Table: ai_prompt_versions

Maintains different versions of a prompt template.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Version ID |
| prompt_id | UUID | FK | Related prompt |
| version_number | INTEGER | NOT NULL | Version number |
| system_prompt | TEXT | Nullable | System-level instructions |
| user_prompt_template | TEXT | NOT NULL | Prompt template |
| parameters | JSONB | Nullable | Template variables |
| is_published | BOOLEAN | DEFAULT FALSE | Published status |
| created_by | UUID | Nullable | Creator |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |

A published prompt version should be immutable. Changes should create a new version.

### 6.6 Table: ai_requests

Tracks AI processing requests.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Request ID |
| organization_id | UUID | Nullable | Organization context |
| requested_by | UUID | Nullable | Requesting user |
| source_module | VARCHAR(100) | NOT NULL | Requesting LMS module |
| provider_id | UUID | FK | Selected provider |
| model_id | UUID | FK | Selected model |
| prompt_version_id | UUID | Nullable, FK | Prompt version |
| request_type | VARCHAR(100) | NOT NULL | Request capability |
| status | VARCHAR(30) | NOT NULL | Queued, Processing, Completed, Failed |
| input_reference | TEXT | Nullable | Reference to protected input storage |
| output_reference | TEXT | Nullable | Reference to protected output storage |
| error_code | VARCHAR(100) | Nullable | Failure code |
| latency_ms | INTEGER | Nullable | Processing duration |
| created_at | TIMESTAMP | NOT NULL | Request creation |
| completed_at | TIMESTAMP | Nullable | Completion time |

Avoid storing full prompts and responses by default when they contain personal, confidential, or educational records. Use controlled storage references and appropriate retention policies.

### 6.7 Table: ai_usage_records

Stores AI token usage and estimated cost.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Usage record ID |
| request_id | UUID | FK | Related AI request |
| organization_id | UUID | Nullable | Organization context |
| provider_id | UUID | FK | Provider used |
| model_id | UUID | FK | Model used |
| input_tokens | BIGINT | DEFAULT 0 | Input tokens |
| output_tokens | BIGINT | DEFAULT 0 | Output tokens |
| total_tokens | BIGINT | DEFAULT 0 | Total tokens |
| estimated_cost | NUMERIC(14,8) | Nullable | Estimated request cost |
| currency | VARCHAR(10) | DEFAULT 'USD' | Cost currency |
| pricing_version | VARCHAR(100) | Nullable | Pricing reference |
| created_at | TIMESTAMP | NOT NULL | Usage timestamp |

### 6.8 Table: ai_usage_limits

Stores usage restrictions.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Limit ID |
| organization_id | UUID | Nullable | Organization scope |
| provider_id | UUID | Nullable | Optional provider scope |
| model_id | UUID | Nullable | Optional model scope |
| request_limit | BIGINT | Nullable | Maximum requests |
| token_limit | BIGINT | Nullable | Maximum tokens |
| cost_limit | NUMERIC(14,8) | Nullable | Maximum cost |
| period | VARCHAR(30) | NOT NULL | Daily, Weekly, Monthly |
| is_enabled | BOOLEAN | DEFAULT TRUE | Limit status |
| created_at | TIMESTAMP | NOT NULL | Creation timestamp |
| updated_at | TIMESTAMP | NOT NULL | Last update |

### 6.9 Table: ai_provider_health

Stores provider availability information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | UUID | PK | Health record ID |
| provider_id | UUID | FK | Provider |
| status | VARCHAR(30) | NOT NULL | Healthy, Degraded, Unavailable |
| response_time_ms | INTEGER | Nullable | Health-check response time |
| checked_at | TIMESTAMP | NOT NULL | Check timestamp |
| error_message | TEXT | Nullable | Sanitized failure information |

### 6.10 Entity Relationship Diagram

```mermaid id="2pkh8d"
erDiagram
    AI_PROVIDERS ||--o{ AI_MODELS : provides
    AI_PROVIDERS ||--o{ AI_REQUESTS : handles
    AI_MODELS ||--o{ AI_REQUESTS : processes
    AI_PROMPT_TEMPLATES ||--o{ AI_PROMPT_VERSIONS : versions
    AI_PROMPT_VERSIONS ||--o{ AI_REQUESTS : uses
    AI_REQUESTS ||--o| AI_USAGE_RECORDS : generates
    AI_PROVIDERS ||--o{ AI_USAGE_LIMITS : controls
    AI_MODELS ||--o{ AI_USAGE_LIMITS : controls
    AI_PROVIDERS ||--o{ AI_PROVIDER_HEALTH : monitors

    AI_PROVIDERS {
        uuid id PK
        string name
        string code
        string status
    }

    AI_MODELS {
        uuid id PK
        uuid provider_id FK
        string model_name
        string capability
        boolean is_enabled
    }

    AI_PROMPT_TEMPLATES {
        uuid id PK
        string name
        string code
        string module
    }

    AI_PROMPT_VERSIONS {
        uuid id PK
        uuid prompt_id FK
        integer version_number
        boolean is_published
    }

    AI_REQUESTS {
        uuid id PK
        uuid provider_id FK
        uuid model_id FK
        uuid prompt_version_id FK
        string source_module
        string status
    }

    AI_USAGE_RECORDS {
        uuid id PK
        uuid request_id FK
        bigint input_tokens
        bigint output_tokens
        numeric estimated_cost
    }

    AI_USAGE_LIMITS {
        uuid id PK
        uuid provider_id FK
        uuid model_id FK
        bigint token_limit
        string period
    }

    AI_PROVIDER_HEALTH {
        uuid id PK
        uuid provider_id FK
        string status
        integer response_time_ms
    }
```

### 6.11 Database Indexes and Constraints

Recommended indexes:

- `ai_providers(code)` — unique.
- `ai_models(provider_id, model_name)` — unique.
- `ai_models(capability, is_enabled)`.
- `ai_prompt_templates(code)` — unique.
- `ai_prompt_versions(prompt_id, version_number)` — unique.
- `ai_requests(organization_id, created_at)`.
- `ai_requests(source_module, status)`.
- `ai_requests(provider_id, model_id, created_at)`.
- `ai_usage_records(request_id)` — unique where one usage record per completed request is enforced.
- `ai_usage_records(organization_id, created_at)`.
- `ai_provider_health(provider_id, checked_at)`.

Use appropriate retention and partitioning strategies for high-volume request and usage tables.

---

# 7. API Design

All AI Management APIs should require authentication and appropriate permissions through M03.

### 7.1 AI Processing APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/ai/generate` | Generate AI text |
| POST | `/api/v1/ai/summarize` | Summarize content |
| POST | `/api/v1/ai/embeddings` | Generate embeddings |
| POST | `/api/v1/ai/requests` | Submit a generic AI request |
| GET | `/api/v1/ai/requests/:requestId` | Get request status |
| GET | `/api/v1/ai/requests/:requestId/result` | Retrieve completed output |

Only capabilities supported by configured models should be exposed.

### 7.2 Provider APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/ai/providers` | List providers |
| POST | `/api/v1/ai/providers` | Register provider |
| GET | `/api/v1/ai/providers/:providerId` | Get provider details |
| PATCH | `/api/v1/ai/providers/:providerId` | Update provider |
| POST | `/api/v1/ai/providers/:providerId/activate` | Activate provider |
| POST | `/api/v1/ai/providers/:providerId/deactivate` | Deactivate provider |
| POST | `/api/v1/ai/providers/:providerId/health-check` | Check provider health |

### 7.3 Model APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/ai/models` | List configured models |
| POST | `/api/v1/ai/models` | Add model configuration |
| GET | `/api/v1/ai/models/:modelId` | Get model details |
| PATCH | `/api/v1/ai/models/:modelId` | Update model configuration |
| POST | `/api/v1/ai/models/:modelId/activate` | Enable model |
| POST | `/api/v1/ai/models/:modelId/deactivate` | Disable model |

### 7.4 Prompt Management APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/ai/prompts` | List prompts |
| POST | `/api/v1/ai/prompts` | Create prompt |
| GET | `/api/v1/ai/prompts/:promptId` | Get prompt details |
| POST | `/api/v1/ai/prompts/:promptId/versions` | Create prompt version |
| POST | `/api/v1/ai/prompts/:promptId/versions/:versionId/publish` | Publish prompt version |
| GET | `/api/v1/ai/prompts/:promptId/versions` | List prompt versions |

### 7.5 Usage and Monitoring APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/ai/usage` | Retrieve AI usage |
| GET | `/api/v1/ai/usage/summary` | Get usage summary |
| GET | `/api/v1/ai/usage/costs` | Get estimated AI cost |
| GET | `/api/v1/ai/health` | Get AI service health |
| GET | `/api/v1/ai/limits` | Get configured usage limits |
| POST | `/api/v1/ai/limits` | Configure usage limits |
| PATCH | `/api/v1/ai/limits/:limitId` | Update usage limits |

### 7.6 AI Text Generation API — Request

```json
{
  "sourceModule": "M06",
  "capability": "text_generation",
  "promptCode": "course_content_generation",
  "organizationId": "organization-uuid",
  "input": {
    "topic": "Introduction to Programming",
    "difficulty": "Beginner",
    "language": "English"
  },
  "options": {
    "temperature": 0.7,
    "maxOutputTokens": 2000
  }
}
```

The organization ID must be validated against the authenticated request context and the caller's permitted scope.

### 7.7 Successful Response

```json
{
  "success": true,
  "message": "AI content generated successfully",
  "data": {
    "requestId": "ai-request-uuid",
    "provider": "configured-provider",
    "model": "configured-model",
    "status": "Completed",
    "output": {
      "text": "Generated learning content..."
    },
    "usage": {
      "inputTokens": 500,
      "outputTokens": 1200,
      "totalTokens": 1700
    },
    "estimatedCost": 0.025
  }
}
```

The values are illustrative. Actual token counts, model names, and costs must come from provider responses and the applicable pricing configuration.

### 7.8 Background Request Response

For long-running AI operations:

```json
{
  "success": true,
  "message": "AI request queued successfully",
  "data": {
    "requestId": "ai-request-uuid",
    "status": "Queued"
  }
}
```

The consuming module can retrieve the status using the request ID.

---

# 8. AI Processing Workflows

### 8.1 Standard AI Request Workflow

```mermaid id="x7k7zd"
sequenceDiagram
    participant Module as LMS Module
    participant API as M11 AI API
    participant Auth as M03
    participant Gateway as AI Gateway
    participant Prompt as Prompt Service
    participant Provider as AI Provider
    participant DB as Database

    Module->>API: Submit AI request
    API->>Auth: Validate identity and permission
    Auth-->>API: Authorized
    API->>Gateway: Process request
    Gateway->>DB: Check quota and configuration
    DB-->>Gateway: Configuration available
    Gateway->>Prompt: Retrieve published prompt
    Prompt-->>Gateway: Prompt template
    Gateway->>Provider: Send AI request
    Provider-->>Gateway: Generated response
    Gateway->>DB: Store request and usage metadata
    Gateway-->>API: Normalized response
    API-->>Module: Return AI result
```

### 8.2 Provider Selection Workflow

```mermaid id="p3q2qg"
flowchart TD
    A[Receive AI Request] --> B[Identify Required Capability]
    B --> C[Retrieve Eligible Models]
    C --> D[Check Provider Status]
    D --> E[Check Model Capability]
    E --> F[Check Organization Configuration]
    F --> G[Check Usage Limits]
    G --> H{Eligible Model Found?}
    H -->|Yes| I[Select Model]
    H -->|No| J[Return No Available Model]
    I --> K[Send Request to Provider]
```

### 8.3 Fallback Workflow

```mermaid id="b8x7qp"
flowchart TD
    A[Send Request to Primary Provider] --> B{Request Successful?}
    B -->|Yes| C[Normalize Response]
    B -->|No| D[Classify Error]
    D --> E{Fallback Allowed?}
    E -->|No| F[Return Failure]
    E -->|Yes| G[Select Eligible Alternative]
    G --> H{Alternative Available?}
    H -->|No| F
    H -->|Yes| I[Retry With Alternative Provider]
    I --> J{Retry Successful?}
    J -->|Yes| C
    J -->|No| F
    C --> K[Record Provider and Usage]
```

Fallback must be controlled. Do not automatically retry requests after an ambiguous timeout if doing so could create duplicate billable requests. Retry only according to the provider's idempotency support and the configured request policy.

### 8.4 Usage Tracking Workflow

1. Receive AI request.
2. Identify the organization and requesting module.
3. Check applicable usage limits.
4. Process the request.
5. Receive provider usage metadata.
6. Record input and output tokens.
7. Calculate estimated cost using the applicable pricing version.
8. Update usage summaries or counters.
9. Expose usage information through monitoring APIs.

If the provider does not return token usage, use a clearly marked estimate rather than treating it as actual consumption.

### 8.5 Cost Calculation

A simplified token-based cost calculation is:

```text
Input Cost =
(Input Tokens / 1,000,000) × Input Price Per Million

Output Cost =
(Output Tokens / 1,000,000) × Output Price Per Million

Total Estimated Cost =
Input Cost + Output Cost
```

Actual pricing may include additional charges for cached input, images, audio, tools, or other provider-specific operations. The cost service should support those pricing dimensions where required.

---

# 9. AI Provider Integration

### 9.1 Provider Configuration

Each AI provider should have:

- Provider name.
- Provider identifier.
- API endpoint.
- Credential reference.
- Supported capabilities.
- Available models.
- Status.
- Timeout settings.
- Retry policy.
- Rate-limit configuration.

### 9.2 Provider Integration Principles

- Use a common adapter interface.
- Keep provider SDKs isolated within adapters.
- Never expose API keys to the frontend.
- Store secrets in a secure secret manager.
- Normalize responses before returning them.
- Track provider-specific usage metadata.
- Apply provider-specific timeout and retry rules.
- Validate provider response structures.
- Handle provider outages gracefully.

### 9.3 Provider Health Monitoring

Provider health can be classified as:

| Status | Meaning |
|---|---|
| Healthy | Provider is responding normally |
| Degraded | Provider is responding slowly or experiencing errors |
| Unavailable | Provider cannot currently process requests |
| Disabled | Provider is intentionally disabled |

Health checks should use safe, low-cost mechanisms wherever available rather than generating unnecessary billable AI requests.

### 9.4 Provider Configuration Example

```json
{
  "provider": "configured-provider",
  "status": "Active",
  "timeoutMs": 30000,
  "retryPolicy": {
    "maxRetries": 2,
    "retryOn": [
      "RATE_LIMIT",
      "TEMPORARY_UNAVAILABLE"
    ]
  }
}
```

This is an illustrative internal configuration, not a provider's exact API request format.

---

# 10. Security and Governance

### 10.1 API Credential Security

- Store provider credentials in a secret manager or secure encrypted store.
- Never return credentials through public APIs.
- Never log API keys.
- Restrict credential access to authorized backend services.
- Support credential rotation.
- Audit provider configuration changes.

### 10.2 Request Security

- Require authentication for internal AI APIs.
- Authorize consuming modules and users.
- Validate request size and supported parameters.
- Apply rate limits.
- Enforce organization-level quotas.
- Prevent unauthorized use of expensive models.
- Validate file inputs before forwarding them to providers.

### 10.3 Data Privacy

- Avoid sending unnecessary personal information to external providers.
- Apply data minimization to AI prompts.
- Use approved providers and models for the relevant data classification.
- Define retention rules for prompts and responses.
- Protect stored AI request data.
- Prevent cross-organization usage-data access.
- Avoid logging sensitive prompt content by default.

### 10.4 AI Output Governance

AI-generated content should be treated as generated material rather than automatically verified information.

- Validate output formats.
- Apply content-safety checks where appropriate.
- Require human review where the consuming workflow requires approval.
- Do not automatically treat AI-generated grades or evaluation decisions as final.
- Keep a record of the model and prompt version used where traceability is needed.

### 10.5 Prompt Injection Protection

- Treat uploaded documents and user-provided text as untrusted input.
- Keep system instructions separate from user-provided content.
- Do not allow user content to override privileged system instructions.
- Restrict tool access and external actions.
- Validate generated structured output before processing it.

---

# 11. Business Rules

| ID | Business Rule |
|---|---|
| BR-01 | All AI requests must pass through the centralized AI gateway |
| BR-02 | Only configured and enabled providers can process requests |
| BR-03 | Only enabled models with the required capability can be selected |
| BR-04 | Every request must identify its consuming module |
| BR-05 | Every request must be associated with the applicable organization context |
| BR-06 | Organization-level usage limits must be enforced |
| BR-07 | AI provider credentials must never be exposed to the frontend |
| BR-08 | Every completed request must record available usage metadata |
| BR-09 | Estimated cost must use the applicable model pricing configuration |
| BR-10 | Published prompt versions must remain immutable |
| BR-11 | Provider fallback must follow configured rules |
| BR-12 | Failed requests must record sanitized failure information |
| BR-13 | Unauthorized modules must not access AI processing services |
| BR-14 | AI usage records must be scoped to authorized organizations |
| BR-15 | AI output must not automatically override consuming-module approval workflows |
| BR-16 | AI requests must follow configured timeout and retry policies |
| BR-17 | Duplicate processing should be prevented where idempotency support is available |
| BR-18 | AI request data must follow approved privacy and retention policies |
| BR-19 | Provider health information must be monitored |
| BR-20 | Provider and model configuration changes must be auditable |

---

# 12. Error Handling

### 12.1 Standard Error Codes

| HTTP Status | Error Code | Description |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid AI request |
| 401 | `UNAUTHORIZED` | Authentication required |
| 403 | `AI_ACCESS_DENIED` | Caller lacks AI permission |
| 404 | `PROVIDER_NOT_FOUND` | Provider does not exist |
| 404 | `MODEL_NOT_FOUND` | Model does not exist |
| 404 | `PROMPT_NOT_FOUND` | Prompt does not exist |
| 409 | `MODEL_DISABLED` | Selected model is disabled |
| 409 | `PROVIDER_UNAVAILABLE` | Provider unavailable |
| 413 | `AI_INPUT_TOO_LARGE` | Request exceeds allowed input size |
| 422 | `UNSUPPORTED_CAPABILITY` | Model does not support requested operation |
| 429 | `AI_QUOTA_EXCEEDED` | Usage limit exceeded |
| 429 | `PROVIDER_RATE_LIMITED` | Provider rate limit reached |
| 500 | `AI_PROCESSING_FAILED` | AI processing failed |
| 502 | `AI_PROVIDER_ERROR` | External provider returned an error |
| 503 | `AI_SERVICE_UNAVAILABLE` | No eligible AI provider is available |
| 504 | `AI_PROVIDER_TIMEOUT` | Provider request timed out |

### 12.2 Error Handling Principles

- Normalize provider-specific errors.
- Do not expose provider credentials or sensitive details.
- Record sanitized error codes.
- Apply controlled retries.
- Avoid uncontrolled fallback loops.
- Preserve request IDs for debugging.
- Mark failed background jobs correctly.
- Ensure failed requests do not create duplicate usage records.

---

# 13. Testing Plan

### 13.1 Unit Testing

| Test Case | Expected Result |
|---|---|
| Register provider | Provider configuration is created |
| Register model | Model configuration is created |
| Select eligible model | Correct model is selected |
| Select disabled model | Model is rejected |
| Retrieve prompt | Published prompt version is returned |
| Generate AI request | Provider adapter is invoked |
| Normalize response | Common response format returned |
| Calculate token cost | Correct estimated cost calculated |
| Check quota | Request allowed or rejected correctly |
| Execute fallback | Eligible alternative is selected |
| Record usage | Usage metadata is stored |

### 13.2 Integration Testing

| Test Case | Expected Result |
|---|---|
| Generate text using configured provider | AI output returned |
| Process request through alternate provider | Correct response returned |
| Provider unavailable | Controlled failure or permitted fallback |
| Request exceeds quota | Request rejected |
| Request with unsupported capability | Validation error returned |
| Publish prompt version | Version becomes available |
| Update provider configuration | Updated configuration is applied |
| Track AI usage | Correct usage record created |
| Retrieve organization usage | Only authorized usage data returned |
| Submit background request | Job is queued and processed |

### 13.3 Security Testing

- Unauthorized AI API access.
- API key exposure.
- Cross-organization usage-data access.
- Prompt injection attempts.
- Oversized request attacks.
- Provider credential leakage in logs.
- Unauthorized provider configuration changes.
- Quota bypass attempts.
- Sensitive prompt-data exposure.
- Improper fallback behavior.

### 13.4 Performance Testing

- Concurrent AI requests.
- High-volume queued AI jobs.
- Provider response latency.
- Prompt retrieval performance.
- Usage aggregation performance.
- Cost calculation performance.
- Rate-limit enforcement under load.

### 13.5 AI Quality Testing

- Prompt output correctness.
- Structured response validity.
- Model capability compatibility.
- Output consistency.
- Prompt version regression.
- Hallucination and unsupported-claim evaluation.
- Language and formatting validation.

---

# 14. Definition of Done

M11 is considered complete when:

- [ ] AI provider management is implemented.
- [ ] AI model configuration is implemented.
- [ ] Provider adapter architecture is implemented.
- [ ] Centralized AI gateway is implemented.
- [ ] Prompt management is implemented.
- [ ] Prompt versioning is implemented.
- [ ] AI request processing is implemented.
- [ ] Response normalization is implemented.
- [ ] Token usage tracking is implemented.
- [ ] AI cost estimation is implemented.
- [ ] Usage limits and quotas are implemented.
- [ ] Provider health monitoring is implemented.
- [ ] Fallback mechanisms are implemented where required.
- [ ] Background processing is implemented where required.
- [ ] API credential security is implemented.
- [ ] Organization-level usage isolation is enforced.
- [ ] Security testing is completed.
- [ ] Unit tests are completed.
- [ ] Integration tests are completed.
- [ ] AI quality testing is completed.
- [ ] API documentation is completed.
- [ ] Technical review is approved.

---

# 15. Pending Decisions

The following decisions must be confirmed against the PRD before implementation.

| ID | Decision | Options / Considerations | Status |
|---|---|---|---|
| PD-01 | AI providers | OpenAI, Gemini, or additional providers | Pending |
| PD-02 | AI model selection | Fixed models or configurable model selection | Pending |
| PD-03 | AI capabilities | Text, summarization, embeddings, translation, etc. | Pending |
| PD-04 | AI processing | Synchronous, asynchronous, or both | Pending |
| PD-05 | Queue technology | Redis/BullMQ or another job queue | Pending |
| PD-06 | Prompt management | Database-managed templates or code-managed prompts | Pending |
| PD-07 | Prompt versioning | Manual approval or automatic versioning | Pending |
| PD-08 | API credential storage | Cloud secret manager or encrypted credential storage | Pending |
| PD-09 | Usage limits | Platform-level and organization-level quotas | Pending |
| PD-10 | Cost tracking | Token-based pricing and provider-specific pricing | Pending |
| PD-11 | Fallback strategy | Primary provider and alternative provider rules | Pending |
| PD-12 | AI request retention | Retention period for request and response metadata | Pending |
| PD-13 | AI output storage | Database, file storage, or consuming-module storage | Pending |
| PD-14 | Human review | Approval requirements for generated content | Pending |
| PD-15 | Provider health checks | Frequency and monitoring approach | Pending |
| PD-16 | AI safety checks | Content moderation and output validation requirements | Pending |
| PD-17 | Organization configuration | Shared platform defaults or organization-specific AI settings | Pending |
| PD-18 | Usage reporting | Daily, weekly, and monthly cost reports | Pending |

---

# 16. Review and Approval

### 16.1 Review Checklist

| Review Area | Responsible Role | Status |
|---|---|---|
| AI requirements validation | Product / Project Team | Pending |
| AI architecture | Backend Developer | Pending |
| Provider integration | Backend Developer | Pending |
| Database design | Backend Developer / Database Reviewer | Pending |
| Prompt management | AI / Backend Developer | Pending |
| Frontend AI configuration | Frontend Developer | Pending |
| Usage and cost tracking | Backend Developer | Pending |
| Security and privacy | Security Reviewer | Pending |
| AI quality testing | QA / AI Reviewer | Pending |
| Final technical approval | Tech Lead | Pending |

### 16.2 Approval

| Role | Name | Approval | Date |
|---|---|---|---|
| Project Reviewer |  | Pending |  |
| Backend Reviewer |  | Pending |  |
| Frontend Reviewer |  | Pending |  |
| AI Reviewer |  | Pending |  |
| QA Reviewer |  | Pending |  |
| Technical Lead |  | Pending |  |

---

# End of Document

**M11 — AI Management LLD**

**Next Module:** M12 — Personalized Learning & AI Assistant
