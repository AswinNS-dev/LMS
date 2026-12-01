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

Uses `GET /learner/dashboard` for real counts, current courses, next lesson, upcoming assessments, recent notifications, recommendations and recent activity. No placeholder statistics are generated. Upcoming assessments exclude passed and expired attempts. Continuing learning goes to the actual next lesson, and recent activity links to the completed lesson or attempt review rather than a generic course page. The page refreshes on window focus, tab visibility and learner progress/notification events, while keeping the existing content visible during background refreshes. Notification titles navigate to their linked learner page; marking read updates the badge. When data is unavailable, the page provides a retry action and explains that the learner schema may not be applied.

### Courses and curriculum

`GET /learner/courses` returns only enrolled courses. The catalogue supports search, `All` / `In Progress` / `Completed` filters, and sorting by recently accessed, progress, title and enrollment date. Cards show real progress, a warning when a course is no longer available, and a completion date when one exists. Course detail returns the ordered modules, lessons and progress. Courses without a curriculum show an honest empty state.

### Learning space

The lesson endpoint returns the lesson, its course, curriculum, resources, previous/next lesson and saved position. Video lessons accept an uploaded video URL or a YouTube/Vimeo embed. Document lessons provide view/download actions; text lessons render safe paragraphs, headings and lists. Progress and position are saved best-effort: on pause, throttled during playback and on unmount, plus explicit completion. There is no fake playback or completion.

### Assessments

- Only assessments for the learner's enrolled courses are listed.
- A learner can start an attempt if it is available, not past due and attempts remain.
- Answers are kept in `localStorage` under `tetravate_attempt_answers_` while the attempt is open; the timer continues if the learner leaves.
- The database clock is authoritative. Submissions after `expires_at` are finalized with zero accepted answers, and the stored review marks the attempt as expired. A browser countdown is only a display; it is never the security boundary.
- An expired attempt is finalized on the server when next read or submitted. Expired attempts are excluded from "active" and "upcoming" state.
- Submission is graded server-side (0–100), respects the passing score and records per-question correctness.
- Attempt history lists submitted attempts newest first, with score, pass state and a result-review link. Result review shows the learner's selection, the correct option, points and explanation supplied by the assessment author, plus an explicit final-submission notice.
- Duplicate submission is rejected with `409 ATTEMPT_ALREADY_SUBMITTED`; the UI refreshes to the existing result instead of creating a second attempt.
- No attempt score, answer key or certificate is fabricated on the client.

### Progress and recommendations

Progress totals come from lesson completion and assessment attempts. The page includes a six-month lesson-completion chart derived from `lesson_progress.completed_at`, assessment attempt history, real course completion dates and explicit empty states. The chart is labelled as recorded learning history and does not estimate study time or streaks. Recommendations are deterministic: incomplete enrolled courses, the next incomplete lesson, and failed assessments below the pass mark. They are not AI-generated and do not claim to be; the UI labels every item `Rule-based` and explains the deterministic reason.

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

- Only the learner's enrolled, published lesson context (limited to 12,000 characters) plus a server-built screen context (limited to 3,000 characters).
- A 2,000-character question limit.
- A fixed governance prompt: stay within course material, do not invent course facts or grades, and cite provided lessons.
- A 30-second abort timeout by default (`AI_TIMEOUT_MS`).
- Up to five course-material references returned with the answer.

When AI is enabled, excerpts of enrolled lesson content and the learner's question are sent to the configured third-party provider. Review that provider's data handling and your organization's privacy requirements before enabling it in production.

States:

| State | Behavior |
| --- | --- |
| `AI_API_KEY` empty | `GET /ai/status` reports `configured: false`; chat returns `503 AI_NOT_CONFIGURED`; the UI explains the assistant is unavailable and offers real material search |
| Upstream failure | `502` with a clear error; the UI offers a retry and a course-materials link |
| Timeout | `504`; the UI reports the timeout |
| Configured | Answers are displayed with references; no score or certificate is generated |

Material search is independent of AI and uses parameterized SQL over the learner's course content. It is labeled as keyword search, not AI output.

### Floating learner assistant

`FloatingAiAssistant.jsx` is mounted once in `LearnerLayout`, so it appears on all thirteen learner routes and is absent from login and the instructor/admin layouts by construction. It is not a second AI implementation:

- It calls the existing `GET /learner/ai/status` and `POST /learner/ai/chat` endpoints with the authenticated learner token.
- It sends only a surface name and optional `courseId`, `lessonId` or `assessmentId`. The server re-resolves and re-authorizes the context from the learner's enrollment; the browser cannot inject authoritative summaries.
- Suggested prompts and labels are surface-specific: dashboard, courses, course, lesson, assessment, progress, recommendations and the full assistant.
- The panel shows learner greeting, messages, suggested questions, input/send, loading, inline error with retry and a course-materials link, references, minimize, close and `Open Full Assistant` (with the current course deep-linked).
- When the provider is not configured, the panel states that honestly and links to real course materials instead of showing a fabricated answer.
- On phones it becomes a bottom sheet with safe-area padding; on larger screens it is a compact 390px panel anchored bottom-right. Escape closes it, focus returns to the launcher, and the conversation is kept in session storage per learner until Close clears it.
- Assessment surfaces receive only assessment metadata and published course material. Questions, option keys, correct answers and other learners' data are never sent to the provider.

## 8.1 Assignment scope review (learner contract)

Status: **scope review only**. No learner assignment route, page, API endpoint, submission flow, or database write was added. Instructor assignment authoring/grading remains owned by the instructor module.

### What exists today

The instructor schema `database/schema/004_instructor_assignments.sql` defines:

| Table | Relevant fields |
| --- | --- |
| `assignments` | `course_id`, `organization_id`, `created_by`, `title`, `description`, `instructions`, `max_marks`, `due_date`, `attachment_url`, `status`, `is_published` |
| `assignment_submissions` | `assignment_id`, `course_id`, `organization_id`, `learner_id`, `enrollment_id`, `submission_text`, `submission_url`, `file_name`, `attempt_number`, `status`, `is_late`, `submitted_at`, `result_published`, `published_at` |
| `assignment_evaluations` | `submission_id`, `evaluator_id`, `marks_awarded`, `feedback`, `action`, `is_latest`, `evaluated_at` |

The instructor module exposes authoring, publish, submission-list, grading, evaluation-history, publish-result and request-resubmission endpoints under `/api/v1/instructor`. It also exposes an instructor-only `GET /instructor/learners/:learnerId/assignments`. There is **no learner-facing assignment endpoint** and no learner assignment page. Database triggers already enforce that a submission's enrollment matches its learner, course and organization.

### Learner requirements if assignments are enabled later

1. **Read contract:** list only `PUBLISHED` assignments for courses where the learner has an active enrollment in the authenticated organization; return title, instructions, max marks, due date, attachment and the learner's own submission state.
2. **Submission contract:** create a submission only with the learner's own `enrollment_id`; reject a mismatched learner/course/organization; enforce the due date on the server and set `is_late` from the server clock, never the browser.
3. **Attempt contract:** allocate `attempt_number` transactionally and allow resubmission only when the latest evaluation action is `RESUBMISSION_REQUESTED` and the assignment still permits it. Duplicate submissions must conflict, not silently overwrite.
4. **Visibility contract:** return marks/feedback only when `result_published = TRUE`; never expose another learner's submission, evaluator identity, draft grade or evaluation history.
5. **File contract:** if file upload is enabled, validate type/size server-side and store an owned reference; do not accept arbitrary URLs or trust client filenames.
6. **UI contract:** if a learner page is added, show published-only items, due dates, late state, submission history, published feedback and honest empty/error states. It must not fabricate marks or completion, and must not alter instructor/admin screens.
7. **Migration contract:** the two `004_*` migrations are independent (`004_instructor_assignments.sql` and `004_learner_demo_seed.sql`); both must be applied in an environment that uses assignments.
8. **Coordination:** agree the endpoint shapes and status transitions with the Instructor developer before implementation. Until then, assignments remain out of the learner navigation and are documented as unsupported rather than simulated.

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

### Checks performed in this environment

- `node --check` passed for the modified backend modules and the learner controller/routes.
- `npm run build` in `frontend` completed successfully (1,739 modules transformed; CSS 190.21 kB, JS 1,937.92 kB; only the existing chunk-size warning).
- The backend ran on port 5000 against local PostgreSQL, and the demo learner `learner@tetravate.local` signed in successfully.
- Dashboard, courses, course detail, learning space, assessments, assessment detail/result, progress, recommendations, AI assistant, certificates, notifications, profile and settings all rendered successfully.
- The floating launcher was present on all 13 learner routes and absent from `/login`. It is mounted only by `LearnerLayout`, so instructor/admin layouts do not render it.
- Courses sorting by title and progress changed card order correctly; search/filter controls remained functional.
- A lesson completion updated dashboard counts, progress totals, recommendations and the six-month history after a `learner:progress-updated` event.
- Assessment start, resume-after-exit, confirmation modal, normal submit (66.67%), exhausted-attempt state and result review were exercised through the UI. The server-side late-submission path returned `expired: true`, a 0 score and discarded late answers; review showed the expired warning. Duplicate submission returned `409 ATTEMPT_ALREADY_SUBMITTED`.
- `GET /learner/ai/status` returned `configured: false` without a key and `POST /learner/ai/chat` returned `503 AI_NOT_CONFIGURED`.
- With a local OpenAI-compatible mock provider, status reported configured, a valid course/lesson chat returned a grounded answer and references, and an unenrolled course returned `403 COURSE_ACCESS_DENIED`. Captured prompts contained assessment metadata and published lesson text only; no questions, option keys or correct answers were sent.
- The floating panel rendered as a desktop bottom-right panel at 1280px and as a mobile bottom sheet at 624px, in light and dark themes. Desktop width was approximately 382 CSS px; mobile width filled the content viewport with a top radius. Suggestion controls were keyboard-focusable after the pill-style fix.
- Notification titles navigated to the linked course. The compact **Mark as read** action cleared the unread state, updated the header badge and persisted `is_read = true` in PostgreSQL. Profile, settings and certificates pages loaded with appropriate read-only/empty states.

### Not executed in this pass

- Video and document lesson playback/resume with real media files.
- End-to-end certificate issuance after completing every lesson in a course.
- Profile save and settings persistence (pages were loaded, but no mutation was submitted).
- A second organization's learner account for cross-tenant leakage testing.
- A real third-party AI provider (only a local mock was used).
- Automated unit/integration tests; the repository has no test framework or test script.

### Manual checklist for a staging environment

1. Apply migrations 003 and the optional learner demo seed to a fresh development database.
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

- Certificates support an optional existing `downloadUrl`; this module does not generate PDF certificates.
- Profile photos are not supported; initials are shown with an explicit note.
- Learners cannot change passwords or emails from this workspace; those are organization-managed.
- Learners can self-enroll in published courses from the **Available to enroll** catalogue. Enrollment still uses the shared enrollment endpoint, and unpublished, archived or already-enrolled courses are excluded.
- The AI assistant is disabled unless an OpenAI-compatible endpoint is configured. Material search is keyword-based, not semantic. A real provider should be evaluated against the governance prompt before production use.
- Recommendations are rule-based and deterministic by design, not AI-generated.
- Curriculum and assessment authoring is outside the learner module. Administrators or instructors populate `course_modules`, `course_lessons`, `learning_resources`, `quizzes` and `quiz_questions` through the instructor workspace.
- Instructor-authored lessons are mirrored read-only into the learner `lessons` table when a learner opens an enrolled course, so the lesson and progress flow works without an instructor schema change. The mirror uses the lesson description as reading text. Published instructor learning resources are read directly from the instructor table and shown on the lesson page; they are not copied. Source edits and deletions are reconciled on the next learner page load. Learner-authored `lessons` and `assessments` remain independent.
- Instructor-published quizzes appear under **Course quizzes** on the learner assessments page. Learner attempts are recorded in `quiz_attempts` and `quiz_responses`; objective questions are auto-marked, written answers wait for instructor evaluation, and scores become visible only after the instructor publishes the result. The separate learner `assessments` flow is unchanged.
- The floating assistant is a viewport overlay. On small screens its bottom sheet can cover lesson navigation while open; minimize/close returns the learner to the controls. It is not a replacement for the full assistant page.
- Learner assignment submission is not implemented. See section 8.1 for the reviewed instructor-side contract and the requirements that must be agreed before a learner flow is added.
- The SQLite demo schema does not include the full assessment and lesson-progress columns; PostgreSQL is the supported verification path.
- Timed assessments are server-enforced but are not proctored. The server rejects late answers and finalizes the attempt; browser-level restrictions, identity verification and exam lockdown are out of scope.
- Notification email delivery is not implemented. Learner notification preferences are stored for future delivery, and the UI states that delivery is not configured.
- The repository has no automated test framework or test script. Verification used syntax checks, a production build, live PostgreSQL API checks and browser checks; no unit or integration test suite was added.
