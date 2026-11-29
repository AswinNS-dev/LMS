# TETRAVATE LMS V1.0 — Learner Module

## 1. Purpose and scope

The learner module gives enrolled learners a complete, tenant-scoped learning workspace:

- Dashboard with real progress, next lesson, upcoming assessments, notifications and recommendations.
- Enrolled course catalogue, course overview and curriculum.
- Video, document and text lessons with resume position and completion tracking.
- Assessments with server-side grading, attempt limits, timed attempts and answer review.
- Progress overview, deterministic recommendations, certificates and notifications.
- AI learning assistant, when configured, plus real course-material keyword search.
- Profile details and learner-local theme/notification settings.

It is learner-only. It does not expose admin or instructor authoring features, and it does not change the existing admin/instructor pages, shared layout or global theme CSS.

## 2. Implementation structure

### Frontend

All learner code lives under `frontend/src/modules/learner`:

| Folder | Responsibility |
| --- | --- |
| `layouts/LearnerLayout.jsx` | Fixed sidebar, header, content frame, mobile drawer, forced focus mode in the learning space |
| `routes/LearnerRoutes.jsx` | Nested learner routes; imports the scoped learner stylesheet |
| `pages/` | Thirteen route views (dashboard through settings) |
| `components/` | Avatars, cards, badges, progress, states, accordions, notification items, sidebar, header, modal and learner guard |
| `hooks/` | `useLearnerResource` data loading and `useTheme` persisted light/dark theme |
| `services/learnerApi.js` | Fetch-based learner API client and response unwrapping |
| `utils/format.js` | Dates, durations, initials and safe internal learner paths |
| `styles/learner.css` | Scoped design tokens, layout, pages, states, responsive and print rules |

The root class is `.lr-root`. All learner CSS is scoped beneath it (or `.lr-standalone` for guard screens), so existing global styles are untouched. The sidebar is `.lr-sidebar`; the collapsed variant uses `.lr-root--rail`, and the learning space uses `.lr-root--focus` to remove content padding.

### Backend

| Layer | File |
| --- | --- |
| Routes | `backend/routes/learnerRoutes.js`, mounted at `/api/v1/learner` in `backend/routes/index.js` |
| Controller | `backend/controllers/learnerController.js` |
| Service | `backend/services/learnerService.js` |
| Data access | `backend/models/learnerModel.js` (parameterized `pg` queries) |
| AI integration | `backend/services/aiService.js` |
| Configuration | `backend/config/env.js` (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT_MS`) |

## 3. Learner routes

| Route | View |
| --- | --- |
| `/learner/dashboard` | Dashboard |
| `/learner/courses` | My Courses |
| `/learner/courses/:courseId` | Course detail and curriculum |
| `/learner/courses/:courseId/learn/:lessonId` | Learning space |
| `/learner/assessments` | Assessments |
| `/learner/assessments/:assessmentId` | Assessment overview, exam or result review |
| `/learner/progress` | Progress |
| `/learner/recommendations` | Recommendations |
| `/learner/ai-assistant` | AI Assistant |
| `/learner/certificates` | Certificates |
| `/learner/notifications` | Notifications |
| `/learner/profile` | Profile |
| `/learner/settings` | Settings |

`App.jsx` keeps `/learner/*` outside the existing `MainLayout`. `AppRoutes.jsx` mounts `LearnerRoutes` before the catch-all route. A learner signing in is redirected to `/learner/dashboard`; a requested learner URL is preserved through login. A non-learner authenticated user sees the learner access-denied screen.

## 4. Data model

`database/schema/003_learner_module.sql` is an additive migration wrapped in a transaction. It creates:

| Table | Key purpose |
| --- | --- |
| `course_modules` | Ordered curriculum sections for a course |
| `lessons` | Ordered lessons with `VIDEO`, `DOCUMENT` or `TEXT` content, duration, publish flag |
| `lesson_resources` | Downloadable documents, links or videos attached to a lesson |
| `lesson_progress` | Per-user lesson status, last video position, last access and completion time |
| `assessments` | Published/draft assessments with duration, passing score, attempt limit, availability and due date |
| `assessment_questions` | MCQ/true-false questions, JSON options, correct index, explanation and points |
| `assessment_attempts` | Per-user attempts, timer expiry, score, pass flag and earned/total points |
| `assessment_answers` | Selected option, correctness and awarded points per question |
| `certificates` | Unique certificate number, status, issue date and optional download URL |
| `notifications` | In-app learner notifications with read state and optional learner link |
| `learner_preferences` | Theme and notification preferences, keyed by user |

The migration also adds indexes for tenant, course, lesson, attempt and notification lookups, and two triggers on existing tables:

- `trg_notify_learner_enrollment` creates a notification when a learner is enrolled.
- `trg_notify_learner_certificate` creates a notification when a certificate is issued.

No existing shared table is altered by this migration. `database/schema/004_learner_demo_seed.sql` is an optional development seed with demo courses, assessments and accounts. It must not be applied to production.

## 5. Security and tenant isolation

- Every learner API route uses `authenticate`, `requireTenant` and `authorizeRoles('LEARNER')`.
- The verified JWT supplies `req.user.id` and `req.user.organizationId`. The frontend never supplies user or organization identifiers.
- All model queries filter by both the authenticated user and their organization where applicable. Course, lesson, assessment, attempt, certificate and notification lookups include tenant predicates.
- Learner access is limited to courses the learner is enrolled in. Attempts and notifications are always filtered by the current user and tenant.
- Question correctness is graded on the server. The client does not decide scores, pass/fail or certificate issuance.
- The backend returns safe error envelopes; database internals are not exposed. Missing tables or an unavailable database become `503 LEARNER_DATA_UNAVAILABLE`.

## 6. Feature behavior

### Dashboard

Uses `GET /learner/dashboard` for real counts, current courses, next lesson, upcoming assessments, recent notifications, recommendations and recent activity. No placeholder statistics are generated. When data is unavailable, the page provides a retry action and explains that the learner schema may not be applied.

### Courses and curriculum

`GET /learner/courses` returns only enrolled courses. The catalogue supports search and `All` / `In Progress` / `Completed` filters based on real progress. Course detail returns the ordered modules, lessons and progress. Courses without a curriculum show an honest empty state.

### Learning space

The lesson endpoint returns the lesson, its course, curriculum, resources, previous/next lesson and saved position. Video lessons accept an uploaded video URL or a YouTube/Vimeo embed. Document lessons provide view/download actions; text lessons render safe paragraphs, headings and lists. Progress and position are saved best-effort: on pause, throttled during playback and on unmount, plus explicit completion. There is no fake playback or completion.

### Assessments

- Only assessments for the learner's enrolled courses are listed.
- A learner can start an attempt if it is available, not past due and attempts remain.
- Answers are kept in `localStorage` under `tetravate_attempt_answers_` while the attempt is open; the timer continues if the learner leaves.
- An expired attempt is finalized on the server when next read or submitted.
- Submission is graded server-side (0–100), respects the passing score and records per-question correctness.
- Result review shows the learner's selection, the correct option, points and explanation supplied by the assessment author.
- No attempt score, answer key or certificate is fabricated on the client.

### Progress and recommendations

Progress totals come from lesson completion and assessment attempts. Recommendations are deterministic: incomplete enrolled courses, the next incomplete lesson, and failed assessments below the pass mark. They are not AI-generated and do not claim to be.

### Certificates

Certificates are issued by the backend when course completion conditions are met (or by the existing issuing flow) and are scoped to the learner. The UI shows issued certificate details and also surfaces a revoked status when that is the real record state. A Download button appears only when the certificate has a real `downloadUrl`; this module does not generate PDFs.

### Notifications

Notifications are created by real enrollment and certificate triggers. The page supports All/Unread filters, mark-one-read and mark-all-read. The header and sidebar badges refresh on notification changes. No test or sample notifications are inserted by the UI.

### Profile and settings

Profile updates change first and last name only; email is organization-managed and read-only. Profile photos and learner password management are explicitly unavailable in this release rather than simulated. Settings persist theme and the three email/deadline/course notification preferences. When email delivery is not configured in the environment, a clear warning is shown.

## 7. API reference

All endpoints require a learner JWT and are tenant-scoped.

| Method | Endpoint | Response |
| --- | --- | --- |
| GET | `/api/v1/learner/dashboard` | Dashboard aggregate |
| GET | `/api/v1/learner/courses` | Enrolled courses |
| GET | `/api/v1/learner/courses/:courseId` | Course + curriculum |
| GET | `/api/v1/learner/lessons/:lessonId` | Lesson, resources, navigation |
| POST | `/api/v1/learner/lessons/:lessonId/complete` | Updated lesson progress and certificate state |
| PUT | `/api/v1/learner/lessons/:lessonId/position` | Saved resume position |
| GET | `/api/v1/learner/assessments` | Available assessments |
| GET | `/api/v1/learner/assessments/:assessmentId` | Assessment detail, active attempt and history |
| POST | `/api/v1/learner/assessments/:assessmentId/attempts` | Started/resumed attempt |
| GET | `/api/v1/learner/assessments/:assessmentId/attempts/:attemptId` | Result and review |
| POST | `/api/v1/learner/assessments/:assessmentId/attempts/:attemptId/submit` | Graded result |
| GET | `/api/v1/learner/progress` | Course/assessment progress and activity |
| GET | `/api/v1/learner/recommendations` | Progress-derived recommendations |
| GET | `/api/v1/learner/certificates` | Certificates |
| GET | `/api/v1/learner/notifications` | Notifications; optional `?filter=unread` |
| POST | `/api/v1/learner/notifications/read-all` | Updated unread count |
| PATCH | `/api/v1/learner/notifications/:notificationId/read` | Updated notification |
| GET | `/api/v1/learner/profile` | Profile and organization |
| PATCH | `/api/v1/learner/profile` | Updated user name |
| GET | `/api/v1/learner/settings` | Preferences and delivery status |
| PUT | `/api/v1/learner/settings` | Saved preferences |
| GET | `/api/v1/learner/ai/status` | `{ configured, model, provider }` |
| POST | `/api/v1/learner/ai/chat` | Assistant answer and course references |
| GET | `/api/v1/learner/ai/materials?q=...` | Keyword material search |

## 8. AI assistant

The assistant is optional and configuration-driven. It calls an OpenAI-compatible `/chat/completions` endpoint with:

- Only the learner's enrolled, published lesson context (limited to 12,000 characters).
- A 2,000-character question limit.
- A fixed governance prompt: stay within course material, do not invent course facts or grades, and cite provided lessons.
- A 30-second abort timeout by default (`AI_TIMEOUT_MS`).
- Up to five course-material references returned with the answer.

When AI is enabled, excerpts of enrolled lesson content and the learner's question are sent to the configured third-party provider. Review that provider's data handling and your organization's privacy requirements before enabling it in production.

States:

| State | Behavior |
| --- | --- |
| `AI_API_KEY` empty | `GET /ai/status` reports `configured: false`; chat returns `503 AI_NOT_CONFIGURED`; the UI explains the assistant is unavailable and offers real material search |
| Upstream failure | `502` with a clear error; the UI preserves the question and allows retry |
| Timeout | `504`; the UI reports the timeout |
| Configured | Answers are displayed with references; no score or certificate is generated |

Material search is independent of AI and uses parameterized SQL over the learner's course content. It is labeled as keyword search, not AI output.

## 9. Error handling and states

- Missing learner schema or unavailable PostgreSQL: `503 LEARNER_DATA_UNAVAILABLE`, with an actionable message and a Retry button.
- Unauthenticated: `401`; invalid/expired token: `401 INVALID_TOKEN`.
- Authenticated non-learner: `403 FORBIDDEN`; missing tenant: `403 TENANT_REQUIRED`.
- Not found: `404`; not enrolled or not authorized for the course/assessment: `403`; invalid input: `400`; attempt limit and assessment availability conflicts: `409`.
- The UI includes skeleton loading, empty states with next actions, inline retryable errors, form validation, busy states, confirmation modals for destructive/irreversible actions, and an explicit AI disabled state.
- No page displays invented counts, scores, certificates or AI answers when the backend cannot supply them.

## 10. Setup

1. Apply the base schema and seed if needed:

   ```bash
   psql -U postgres -d tetravate_lms -f database/schema/001_initial_schema.sql
   psql -U postgres -d tetravate_lms -f database/schema/002_seed_data.sql
   ```

2. Apply the learner migration:

   ```bash
   psql -U postgres -d tetravate_lms -f database/schema/003_learner_module.sql
   ```

3. Optional local demo data:

   ```bash
   psql -U postgres -d tetravate_lms -f database/schema/004_learner_demo_seed.sql
   ```

   Demo learner: `learner@tetravate.local` / `Learner@12345`.
   Demo instructor: `instructor@tetravate.local` / `Learner@12345`.

4. Configure `backend/.env` from `backend/.env.example`. Add AI values only if an assistant is available:

   ```env
   AI_API_KEY=
   AI_BASE_URL=https://api.openai.com/v1
   AI_MODEL=gpt-4o-mini
   AI_TIMEOUT_MS=30000
   ```

5. Run the backend and frontend as documented in the main README.

## 11. Verification checklist

### Automated checks performed in this environment

- `node --check` passed for `learnerModel.js`, `learnerService.js`, `aiService.js`, `learnerController.js`, `learnerRoutes.js`, `config/env.js`, `routes/index.js` and `server.js`.
- `npm run build` in `frontend` completed successfully (1,556 modules transformed; no compile errors).
- Backend started on port 5000.
- `GET /` returned `200`.
- Learner endpoints without a token returned `401`.
- A valid non-learner token returned `403`.
- A malformed course/lesson/assessment UUID returned `400` before reaching SQL.
- A valid learner token with PostgreSQL unavailable returned `503 LEARNER_DATA_UNAVAILABLE` with the expected JSON envelope.
- `GET /learner/ai/status` returned `configured: false` without an AI key.
- `POST /learner/ai/chat` returned `503 AI_NOT_CONFIGURED` without an AI key.

Database-backed end-to-end checks could not be executed in this environment because PostgreSQL/psql and the Docker daemon were unavailable. The migration files and SQL were reviewed statically; they must be applied and exercised in an environment with PostgreSQL before production sign-off.

### Manual database-backed checklist

1. Apply migrations 003 (and optional 004) to a fresh development database.
2. Sign in as the demo learner and confirm the dashboard loads real enrolled courses only.
3. Open a course, open each lesson type and confirm video resume, document links and text rendering.
4. Complete lessons and confirm progress and the next-lesson navigation update.
5. Start an assessment, reload the page, confirm saved answers, submit and confirm server-side score and review.
6. Exceed the attempt limit, reach the due date and let a timer expire to confirm each guard.
7. Complete a course and confirm certificate issuance, notification creation and download state.
8. Mark notifications read individually and in bulk; confirm badges update.
9. Update the profile name and settings, reload and confirm persistence and theme.
10. Test with a second organization's learner and confirm no course, attempt, certificate or notification leakage.
11. Test a non-learner account against every learner route and API endpoint.
12. Test responsive layouts at desktop, tablet and phone widths, keyboard navigation, focus states and reduced motion.

## 12. Known limitations

- No PostgreSQL server or Docker daemon was available for this implementation session, so database-backed end-to-end verification remains outstanding.
- Certificates support an optional existing `downloadUrl`; this module does not generate PDF certificates.
- Profile photos are not supported; initials are shown with an explicit note.
- Learners cannot change passwords or emails from this workspace; those are organization-managed.
- Learners cannot self-enroll; courses appear after an administrator enrolls them.
- The AI assistant is disabled unless an OpenAI-compatible endpoint is configured. Material search is keyword-based, not semantic.
- Recommendations are rule-based and deterministic by design, not AI-generated.
- Curriculum and assessment authoring is outside the learner module. Administrators or instructors must populate `course_modules`, `lessons` and `assessments`; otherwise the learner pages correctly show empty states. The optional `004` demo seed exists only to make local exploration possible.
- The assessment countdown is enforced by the learner UI. If a timed attempt expires while the page is closed, the next read finalizes it with no submitted answers. A direct API submission after expiry is still accepted, so timed assessments should not be treated as high-stakes proctored exams in this version.
- Notification email delivery is not implemented. Learner notification preferences are stored for future delivery, and the UI states that delivery is not configured.
- The repository has no automated test framework or test script. Verification for this delivery used syntax checks, a production build and HTTP smoke checks; no unit or integration test suite was added.
