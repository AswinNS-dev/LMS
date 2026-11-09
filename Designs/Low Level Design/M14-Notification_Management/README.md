# TETRAVATE LMS – M15 Subscription & Billing Management
## Low-Level Design (LLD)

| Document Detail | Value |
|---|---|
| Project | TETRAVATE LMS |
| Module ID | M15 |
| Module Name | Subscription & Billing Management |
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
| 4 | [Database Design](#4-database-design) | Tables and relationships |
| 5 | [API Design](#5-api-design) | Subscription and billing endpoints |
| 6 | [Main Workflows](#6-main-workflows) | Subscription and payment workflows |
| 7 | [Business Rules](#7-business-rules) | Billing and subscription rules |
| 8 | [Error Handling](#8-error-handling) | Error codes and responses |
| 9 | [Security Requirements](#9-security-requirements) | Payment and billing security |
| 10 | [Testing Plan](#10-testing-plan) | Functional and integration testing |
| 11 | [Definition of Done](#11-definition-of-done) | Completion criteria |
| 12 | [Pending Decisions](#12-pending-decisions) | Items requiring confirmation |

---

# 1. Module Overview

## 1.1 Purpose

The Subscription & Billing Management module manages organization subscriptions, subscription plans, payment transactions, billing history, and subscription renewals.

It allows TETRAVATE Platform Admins to manage available plans and enables organizations to subscribe to plans and monitor their billing information.

## 1.2 Primary Users

- TETRAVATE Platform Admin
- Organization Admin

## 1.3 Technical Decisions

| Area | Proposed Decision |
|---|---|
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Payment Integration | External Payment Gateway |
| Architecture | Layered Modular Architecture |
| Billing Model | Subscription-based |
| Payment Processing | Gateway-managed |
| Invoice Generation | Application-generated or gateway-provided |
| Payment Verification | Verified server-side through gateway |

## 1.4 Module Dependencies

| Module ID | Module Name | Dependency |
|---|---|---|
| M02 | Organization Management | Organization information |
| M03 | Authentication & Authorization | User authentication and permissions |
| M04 | User Management | Organization Admin information |
| M01 | Platform Administration | Platform-level plan and subscription administration |

---

# 2. Module Responsibilities

## 2.1 Included Responsibilities

- Create and manage subscription plans.
- Display available subscription plans.
- Allow organizations to subscribe to plans.
- Manage subscription activation.
- Manage subscription renewals.
- Track subscription expiration.
- Manage payment transactions.
- Maintain payment history.
- Generate and maintain invoices.
- Manage subscription cancellation.
- Handle failed payments.
- Track subscription status.
- Enforce organization-level subscription access.

## 2.2 Excluded Responsibilities

| Responsibility | Responsible Module |
|---|---|
| Organization creation | M02 |
| User authentication | M03 |
| Organization user management | M04 |
| Course creation and management | M05 |
| Learning content management | M06 |
| Analytics and reporting | M13 |

M15 manages the commercial relationship between TETRAVATE and its organizations. It does not manage the actual LMS learning functionality.

---

# 3. Technical Architecture

## 3.1 Architecture Overview

M15 follows the layered architecture used throughout TETRAVATE LMS.

| Component | Responsibility |
|---|---|
| Subscription Routes | Defines subscription endpoints |
| Subscription Controller | Handles HTTP requests |
| Subscription Service | Implements subscription business logic |
| Subscription Repository | Handles subscription database operations |
| Plan Service | Manages available plans |
| Payment Service | Integrates with payment gateway |
| Webhook Controller | Receives payment gateway notifications |
| Invoice Service | Generates and retrieves invoices |
| Billing Service | Handles billing history and payment records |
| Authentication Middleware | Verifies user identity |
| Authorization Middleware | Checks permissions |

## 3.2 Component Diagram

```mermaid
flowchart TD
    A[Organization Admin / Platform Admin]
    B[Subscription UI]
    C[Subscription API]
    D[Subscription Controller]
    E[Subscription Service]
    F[Plan Service]
    G[Payment Service]
    H[Invoice Service]
    I[Subscription Repository]
    J[(PostgreSQL Database)]
    K[Payment Gateway]
    L[Webhook Controller]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    E --> G
    E --> H
    E --> I
    I --> J
    G --> K
    K --> L
    L --> E
    E --> I
```

## 3.3 Proposed Folder Structure

```text
src/
│
├── modules/
│   └── subscription/
│       ├── subscription.routes.js
│       ├── subscription.controller.js
│       ├── subscription.service.js
│       ├── subscription.repository.js
│       ├── plan.service.js
│       ├── payment.service.js
│       ├── invoice.service.js
│       ├── billing.service.js
│       ├── webhook.controller.js
│       ├── subscription.validator.js
│       └── subscription.constants.js
│
├── middleware/
│   ├── authenticate.js
│   ├── authorize.js
│   └── error-handler.js
│
└── app.js
```

---

# 4. Database Design

## 4.1 Database Overview

Database: PostgreSQL

The initial implementation requires the following tables:

1. `subscription_plans`
2. `subscriptions`
3. `payments`
4. `invoices`

## 4.2 Subscription Plans Table

Table Name: `subscription_plans`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR(100) | Plan name |
| description | TEXT | Plan description |
| price | DECIMAL(12,2) | Plan price |
| billing_interval | VARCHAR(20) | Monthly or Yearly |
| currency | VARCHAR(3) | Currency code |
| max_users | INTEGER | Maximum allowed users |
| is_active | BOOLEAN | Plan availability |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 4.3 Subscriptions Table

Table Name: `subscriptions`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | Owning organization |
| plan_id | UUID | Selected plan |
| status | VARCHAR(30) | Trial, Active, Past Due, Cancelled, Expired |
| start_date | TIMESTAMPTZ | Subscription start |
| end_date | TIMESTAMPTZ | Current subscription end |
| next_billing_date | TIMESTAMPTZ | Next billing date |
| auto_renew | BOOLEAN | Renewal setting |
| cancelled_at | TIMESTAMPTZ | Cancellation timestamp |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Last update timestamp |

## 4.4 Payments Table

Table Name: `payments`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| subscription_id | UUID | Related subscription |
| organization_id | UUID | Owning organization |
| gateway_transaction_id | VARCHAR(255) | Payment gateway reference |
| amount | DECIMAL(12,2) | Transaction amount |
| currency | VARCHAR(3) | Currency code |
| status | VARCHAR(30) | Pending, Successful, Failed, Refunded |
| payment_method | VARCHAR(50) | Payment method type |
| paid_at | TIMESTAMPTZ | Successful payment timestamp |
| created_at | TIMESTAMPTZ | Transaction creation timestamp |

## 4.5 Invoices Table

Table Name: `invoices`

| Column | Data Type | Constraint / Description |
|---|---|---|
| id | UUID | Primary Key |
| subscription_id | UUID | Related subscription |
| payment_id | UUID | Related payment, if applicable |
| organization_id | UUID | Owning organization |
| invoice_number | VARCHAR(100) | Unique invoice number |
| subtotal | DECIMAL(12,2) | Amount before tax |
| tax_amount | DECIMAL(12,2) | Applicable tax |
| total_amount | DECIMAL(12,2) | Final invoice amount |
| currency | VARCHAR(3) | Currency code |
| status | VARCHAR(30) | Draft, Issued, Paid, Void |
| issued_at | TIMESTAMPTZ | Issue timestamp |
| created_at | TIMESTAMPTZ | Creation timestamp |

## 4.6 Database Relationships

```text
SUBSCRIPTION_PLANS
        |
        | 1
        |
        | N
  SUBSCRIPTIONS
        |
        +----------------+
        |                |
        | 1              | 1
        |                |
        | N              | N
     PAYMENTS         INVOICES
```

An organization can have subscription records over time.

A subscription belongs to one plan.

A subscription can have multiple payment transactions and invoices.

## 4.7 Database Constraints

1. Subscription records must belong to valid organizations.
2. Every subscription must reference a valid plan.
3. Payment transactions must have unique gateway transaction references where provided.
4. Invoice numbers must be unique.
5. Amounts must be non-negative.
6. Payment status changes must be handled through verified payment events.
7. Historical payment and invoice records must not be permanently deleted.
8. Store monetary values using fixed-precision decimal types, not floating-point types.

---

# 5. API Design

Base URL:

`/api/v1`

## 5.1 Subscription Plan APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /subscription-plans | Create a plan |
| GET | /subscription-plans | List available plans |
| GET | /subscription-plans/:id | Get plan details |
| PATCH | /subscription-plans/:id | Update a plan |
| PATCH | /subscription-plans/:id/deactivate | Deactivate a plan |

Platform Admin access is required for plan administration.

## 5.2 Organization Subscription APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /subscriptions | Subscribe to a plan |
| GET | /subscriptions/current | Get current subscription |
| GET | /subscriptions/history | Get subscription history |
| POST | /subscriptions/:id/cancel | Cancel subscription |
| PATCH | /subscriptions/:id/renewal | Update auto-renew setting |

## 5.3 Payment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /payments/checkout | Initiate payment |
| GET | /payments/history | Retrieve payment history |
| GET | /payments/:id | Get payment details |
| POST | /webhooks/payment | Receive gateway payment events |

Webhook endpoints must verify the gateway signature and event authenticity.

## 5.4 Invoice APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /invoices | List organization invoices |
| GET | /invoices/:id | Get invoice details |
| GET | /invoices/:id/download | Download invoice |

## 5.5 Example Subscription Request

```json
{
  "plan_id": "plan-uuid"
}
```

The organization ID must be obtained from the authenticated organization context, not trusted from the client request.

## 5.6 Example Payment Initiation Response

```json
{
  "success": true,
  "data": {
    "payment_id": "payment-uuid",
    "status": "Pending",
    "checkout_url": "https://payment-gateway.example/checkout"
  }
}
```

The checkout URL is supplied by the payment gateway, not constructed by the application.

---

# 6. Main Workflows

## 6.1 Subscription Activation Workflow

1. Organization Admin opens subscription plans.
2. System displays available plans.
3. Admin selects a plan.
4. Backend verifies the selected plan is active.
5. Backend creates a pending subscription/payment attempt.
6. Payment Service initiates checkout with the gateway.
7. Organization Admin completes payment.
8. Payment gateway sends a verified webhook event.
9. Backend verifies the webhook signature and event.
10. Payment record is updated.
11. Subscription becomes Active after confirmed successful payment.
12. Invoice is generated or retrieved.
13. Organization Admin can view subscription details.

## 6.2 Payment Failure Workflow

1. Organization Admin initiates checkout.
2. Payment gateway processes the transaction.
3. Payment fails or is declined.
4. Gateway sends a verified failure event.
5. Backend updates payment status to Failed.
6. Subscription is not activated based on the failed payment.
7. Organization Admin can retry payment.

## 6.3 Subscription Cancellation Workflow

1. Organization Admin requests cancellation.
2. Backend verifies cancellation permission.
3. Backend updates the renewal setting or cancellation schedule.
4. Subscription status and cancellation timestamp are updated according to the cancellation policy.
5. Organization Admin receives confirmation.

The product must decide whether cancellation takes effect immediately or at the end of the paid billing period.

---

# 7. Business Rules

| Rule ID | Business Rule |
|---|---|
| BR-01 | Only Platform Admins can create and manage subscription plans. |
| BR-02 | Only authorized Organization Admins can manage their organization's subscription. |
| BR-03 | An organization must select an active plan to subscribe. |
| BR-04 | A subscription is activated only after verified payment success, unless an approved free or trial plan applies. |
| BR-05 | Payment status must be updated using verified gateway events. |
| BR-06 | Duplicate payment webhook events must not create duplicate transactions or activate subscriptions repeatedly. |
| BR-07 | Subscription renewal must follow the selected billing interval. |
| BR-08 | Cancellation must follow the configured cancellation policy. |
| BR-09 | Expired subscriptions must follow the platform's access policy. |
| BR-10 | Payment and invoice history must be retained. |
| BR-11 | Organizations must not access another organization's billing records. |
| BR-12 | Amounts and currencies must be validated against the selected plan and gateway transaction. |

---

# 8. Error Handling

| Error Code | HTTP Status | Description |
|---|---|---|
| UNAUTHORIZED | 401 | User is not authenticated |
| FORBIDDEN | 403 | User lacks billing permissions |
| PLAN_NOT_FOUND | 404 | Subscription plan does not exist |
| PLAN_INACTIVE | 409 | Selected plan is inactive |
| SUBSCRIPTION_NOT_FOUND | 404 | Subscription does not exist |
| PAYMENT_FAILED | 402 | Payment was unsuccessful |
| INVALID_PAYMENT_EVENT | 400 | Invalid gateway event |
| DUPLICATE_PAYMENT | 409 | Duplicate transaction attempt or event |
| SUBSCRIPTION_ALREADY_CANCELLED | 409 | Subscription is already cancelled |
| BILLING_OPERATION_FAILED | 500 | Unexpected billing failure |

---

# 9. Security Requirements

1. Never store raw card numbers, CVVs, or payment credentials in the LMS database.
2. Use a trusted payment gateway for payment processing.
3. Verify webhook signatures before processing events.
4. Make webhook processing idempotent.
5. Never activate a subscription based only on frontend payment success.
6. Enforce organization-level access for subscription, payment, and invoice records.
7. Store gateway references securely.
8. Protect billing endpoints with authentication and authorization.
9. Use HTTPS for payment-related communication.
10. Keep audit records for subscription and billing changes.

---

# 10. Testing Plan

| Test ID | Scenario | Expected Result |
|---|---|---|
| TC-01 | Platform Admin creates a plan | Plan created |
| TC-02 | Organization Admin views available plans | Active plans displayed |
| TC-03 | Organization subscribes to active plan | Payment initiated |
| TC-04 | Organization selects inactive plan | Request rejected |
| TC-05 | Gateway confirms successful payment | Subscription activated |
| TC-06 | Gateway reports failed payment | Subscription not activated |
| TC-07 | Invalid webhook signature received | Event rejected |
| TC-08 | Duplicate successful webhook received | No duplicate activation |
| TC-09 | Organization Admin views payment history | Own organization history displayed |
| TC-10 | User accesses another organization's invoice | Access denied |
| TC-11 | Organization cancels subscription | Cancellation policy applied |
| TC-12 | Subscription reaches expiry | Expiration policy applied |
| TC-13 | Invoice download requested | Correct invoice returned |

---

# 11. Definition of Done

M15 is considered implementation-complete when:

- [ ] Subscription plan management works.
- [ ] Organizations can view available plans.
- [ ] Subscription creation works.
- [ ] Payment gateway integration works.
- [ ] Webhook signature verification works.
- [ ] Duplicate payment events are handled safely.
- [ ] Subscription activation works after verified payment.
- [ ] Subscription cancellation works.
- [ ] Subscription renewal rules are implemented.
- [ ] Payment history is available.
- [ ] Invoice generation and retrieval work.
- [ ] Organization-level billing access is enforced.
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Payment gateway sandbox testing is completed.
- [ ] API documentation is available.

---

# 12. Pending Decisions

| No. | Decision | Current Proposal | Status |
|---|---|---|---|
| 1 | Billing frequency | Monthly and Yearly | Pending |
| 2 | Payment gateway | To be selected | Pending |
| 3 | Free trial | To be confirmed | Pending |
| 4 | Subscription cancellation | End of paid billing period | Pending |
| 5 | Failed payment handling | Allow retry and define grace period | Pending |
| 6 | Invoice format | PDF | Pending |
| 7 | Tax calculation | Based on applicable billing rules | Pending |
| 8 | Plan limits | User limits and feature limits | Pending |
| 9 | Automatic renewal | Optional, subject to payment gateway support | Pending |
| 10 | Expired subscription access | Restrict selected organization features | Pending |

---

# Document Review and Approval

| Role | Responsibility | Approval |
|---|---|---|
| Product / Project Team | Validate billing requirements | Pending |
| Backend Developer | Review architecture and APIs | Pending |
| Frontend Developer | Review subscription and checkout workflows | Pending |
| QA Engineer | Review payment and subscription test scenarios | Pending |
| Technical Lead | Approve technical design | Pending |

---

**End of Document**

*TETRAVATE LMS – M15 Subscription & Billing Management LLD*

*Version 1.0 – Draft pending team review and approval.*
