# M11–M15 — AI, Analytics, Notifications & Subscriptions

**LLD Reference:** `M11-AI_Management`, `M12-Personalized_Learning_AI_Assistant`, `M13-Analytics_Reporting`, `M14-Notification_Management`, `M15-Subscription_Billing_Management`  
**Current Phase:** V1.0 Core Implemented (AI configurable via `AI_API_KEY`; Messaging scheduled Phase 9)

---

## M11 & M12 — AI Management & Personalized Learning Assistant
- **Backend:** `backend/services/aiService.js` + `backend/config/env.js` (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT_MS`).
- **Learner:** `AiAssistantPage.jsx` (course-material keyword search + OpenAI-compatible study assistant when `AI_API_KEY` is configured), `RecommendationsPage.jsx` (deterministic next-lesson and assessment recommendations).

## M13 — Analytics & Reporting
- **Platform Admin:** `AnalyticsReports.jsx`, `PlatformDashboard.jsx` (global tenant & revenue analytics).
- **Org Admin:** `ReportsAnalytics.jsx`, `OrganizationDashboard.jsx` (enrollment trends, course performance).
- **Instructor:** `Analytics.jsx`, `Reports.jsx` (cohort engagement & assessment pass rates).

## M14 — Notification Management
- **Platform Admin:** `NotificationsPage.jsx`.
- **Learner:** `NotificationsPage.jsx` (backed by PostgreSQL triggers `trg_notify_learner_enrollment` and `trg_notify_learner_certificate`).

## M15 — Subscription & Billing Management
- **Platform Admin:** `SubscriptionManagement.jsx` (manage `Starter`, `Growth`, `Enterprise` plans and tenant plan assignments; `008_platform_admin_module.sql`).
