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
| `/learner/settings` | Settings (accessibility + offline controls) |
| `/learner/study-planner` | Personal study planner and weekly goal |
| `/learner/calendar` | Learning calendar and day agenda |
| `/learner/notes` | Personal notes |
| `/learner/bookmarks` | Saved lessons, courses and resources |
| `/learner/flashcards` | Flashcard decks and spaced review |
| `/learner/practice` | Practice zone (quick, topic, revision, AI sets) |
| `/learner/discussions` | Course discussion forum |
| `/learner/achievements` | Achievement badges and learning streak |
| `/learner/leaderboard` | Opt-in cohort leaderboard |
| `/learner/documents` | Personal document library |
| `/learner/feedback` | Course feedback |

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
## 13. Learner Experience Phase 2 (additive)

Phase 2 keeps the original 13 learner routes and adds 11 learner-owned pages plus enhancements inside existing surfaces. All styles are scoped to the learner shell and reuse the existing `--lr-*` palette; no global CSS reset or replacement theme was introduced. The implementation is additive at every layer: new tables, new services/models, new routes under `/api/v1/learner/experience`, and new frontend components imported only by learner pages.

### 13.1 Feature map

| # | Feature | Entry point | Behaviour |
| --- | --- | --- | --- |
| 01 | Personal study planner | `/learner/study-planner`, dashboard widget | Week view, create/edit/complete/delete sessions, weekly goal, conflict detection, overdue state, deep link to lesson/course |
| 02 | My notes | `/learner/notes` | Create, edit, favourite, search and delete notes; optimistic-concurrency `updatedAt` check returns `409 NOTE_CONFLICT` with the server copy |
| 03 | Bookmarks | `/learner/bookmarks`, star control on lessons/courses | Save `LESSON`, `COURSE` or `RESOURCE` items with an optional note; toggle from the owning page |
| 04 | Learning calendar | `/learner/calendar` | Month grid plus day agenda combining study sessions, assessment due dates and assignment deadlines; overdue highlighting |
| 05 | Flashcards | `/learner/flashcards` | Decks, cards, study queue and SM-2-style rating (`AGAIN`/`HARD`/`GOOD`/`EASY`); review history stored per learner |
| 06 | Practice zone | `/learner/practice` | `QUICK`, `TOPIC`, `REVISION` and `AI` sessions; server-graded answers; practice never writes graded `assessment_attempts` |
| 07 | Course discussion forum | `/learner/discussions` | Threads scoped to an enrolled course, replies, likes, reporting and author-only edit/delete; moderation reports stored for staff review |
| 08 | Advanced video learning | Learning Space | Playback speed, ±10 s, PiP, fullscreen, keyboard shortcuts, timestamp bookmarks and clickable transcript |
| 09 | AI tutor | Full assistant + floating assistant | Existing assistant upgraded with route-aware surfaces, quick prompts and course-material citations |
| 10 | AI practice generator | Practice Zone → AI practice | Generates grounded MCQ sets from a course/lesson, previews them, starts a practice session and keeps the set in history |
| 11 | AI summarizer | Learning Space → lesson AI panel | Summary, key points and glossary generated from the lesson content; cached and clearly labelled as AI-generated |
| 12 | Personalised learning paths | Recommendations page | Deterministic, ordered next-step path with reasons and a coach note; cached server-side |
| 13 | Achievement badges | `/learner/achievements` | Seeded badge definitions, earned state and progress computed from real activity |
| 14 | Learning streaks | Achievements page, dashboard strip | Consecutive UTC activity days from `learner_activity_days`; current and longest streak |
| 15 | Leaderboard | `/learner/leaderboard` | Opt-in, weekly/monthly/all-time, weighted score, anonymous/custom display name, self rank; default off |
| 16 | Offline learning | Learning Space + settings | Saves lesson payload in IndexedDB, queues completion/position actions while offline, flushes them when back online |
| 17 | Global learning search | Learner header | Searches courses, lessons, notes, bookmarks, flashcards, discussions and practice sets; recent searches stored per learner |
| 18 | Personal document library | `/learner/documents` | Authenticated upload (base64, app limit 5 MB within the 8 MB JSON limit), metadata, authenticated download and delete; learner-owned only |
| 19 | Accessibility preferences | `/learner/settings` | Font scale 90–150, text spacing 0–2, reduced motion, high contrast, captions and transcript defaults; persisted and applied live |
| 20 | Course feedback | `/learner/feedback` | Per-course rating, comments and optional suggestions; one current feedback record per learner/course, list shows submitted feedback |

### 13.2 Data model (migration 010)

`database/schema/010_learner_experience.sql` (PostgreSQL) and `database/schema/sqlite/010_learner_experience.sql` (demo fallback) are additive and idempotent. No existing table is dropped, truncated or renamed. New tables:

| Area | Tables |
| --- | --- |
| Planner | `learner_study_sessions`, `learner_study_goals` |
| Notes and bookmarks | `learner_notes`, `learner_bookmarks` |
| Flashcards | `learner_flashcard_decks`, `learner_flashcards`, `learner_flashcard_reviews` |
| Practice and AI | `learner_practice_sessions`, `learner_practice_questions`, `learner_ai_practice_sets` |
| Community | `learner_discussion_threads`, `learner_discussion_replies`, `learner_discussion_likes`, `learner_discussion_reports` |
| Video | `learner_video_bookmarks` |
| Personalisation | `learner_learning_paths`, `learner_achievement_definitions`, `learner_achievements`, `learner_activity_days`, `learner_leaderboard_settings` |
| Convenience | `learner_search_history`, `learner_documents`, `learner_offline_downloads`, `learner_accessibility_preferences`, `learner_course_feedback` |

Every table carries `organization_id` and `learner_id` (or a derived learner key through its parent), timestamps and the indexes required by the list queries. Achievement definitions are seeded in the same migration with `ON CONFLICT DO NOTHING` semantics; the SQLite script uses `INSERT OR IGNORE`. `dbBootstrap.js` registers both scripts and verifies checksums through `schema_migrations`.
### 13.3 API reference

All routes require `authenticate`, `requireTenant` and `authorizeRoles('LEARNER')`, and are mounted under `/api/v1/learner/experience`. The caller's user and organization ids always come from the JWT.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/planner/overview` | Today, upcoming sessions, week summary, goal, streak hint |
| GET | `/planner/sessions?from=&to=` | Sessions in a date range |
| POST | `/planner/sessions` | Create a study session; conflict list returned |
| PATCH | `/planner/sessions/:sessionId` | Update title, date, time, duration, course/lesson, objective |
| POST | `/planner/sessions/:sessionId/complete` | Mark complete (idempotent) |
| DELETE | `/planner/sessions/:sessionId` | Delete an owned session |
| PUT | `/planner/goal` | Save weekly target sessions/minutes |
| GET | `/notes?search=&courseId=&favourite=` | Filtered notes |
| POST | `/notes` | Create note |
| PATCH | `/notes/:noteId` | Update note with `updatedAt` concurrency check |
| DELETE | `/notes/:noteId` | Delete note |
| GET | `/bookmarks?type=` | Bookmarks with resolved titles and links |
| POST | `/bookmarks` | Create or return existing bookmark |
| DELETE | `/bookmarks/:bookmarkId` | Remove bookmark |
| GET | `/calendar?from=&to=` | Events (sessions, assessment due, assignment due) plus sessions |
| GET | `/flashcards` | Decks, due counts and weekly review totals |
| POST | `/flashcards` | Create deck |
| GET | `/flashcards/:deckId` | Deck and cards |
| PATCH | `/flashcards/:deckId` | Update deck |
| DELETE | `/flashcards/:deckId` | Delete deck and cards |
| GET | `/flashcards/:deckId/queue?limit=` | Due study queue |
| POST | `/flashcards/:deckId/cards` | Add card |
| PATCH | `/flashcards/cards/:cardId` | Edit card |
| DELETE | `/flashcards/cards/:cardId` | Delete card |
| POST | `/flashcards/cards/:cardId/review` | Submit `AGAIN`/`HARD`/`GOOD`/`EASY`; updates scheduling |
| GET | `/practice/overview` | Stats, topics, recent sessions |
| POST | `/practice/sessions` | Start `QUICK`/`TOPIC`/`REVISION` session |
| GET | `/practice/sessions/:sessionId` | Session and questions (answers hidden until answered) |
| POST | `/practice/sessions/:sessionId/answer` | Grade one answer |
| POST | `/practice/sessions/:sessionId/complete` | Finalise and score |
| GET | `/discussions?courseId=&search=&sort=` | Enrolled-course threads |
| POST | `/discussions` | Create thread |
| GET | `/discussions/:threadId` | Thread and replies |
| PATCH | `/discussions/:threadId` | Author edit |
| DELETE | `/discussions/:threadId` | Author delete |
| POST | `/discussions/:threadId/replies` | Add reply |
| DELETE | `/discussions/replies/:replyId` | Author delete reply |
| POST | `/discussions/likes` | Toggle like on a thread/reply |
| POST | `/discussions/reports` | Report content for moderation |
| GET | `/lessons/:lessonId/video-bookmarks` | Timestamp bookmarks for a lesson |
| POST | `/lessons/:lessonId/video-bookmarks` | Save a timestamp bookmark |
| DELETE | `/lessons/:lessonId/video-bookmarks/:bookmarkId` | Remove timestamp bookmark |
| POST | `/ai/practice-sets` | Generate a grounded AI practice set |
| GET | `/ai/practice-sets` | Previous AI sets |
| GET | `/ai/practice-sets/:setId` | One set with questions |
| DELETE | `/ai/practice-sets/:setId` | Delete set |
| POST | `/ai/practice-sets/:setId/start` | Start practice from a generated set |
| POST | `/ai/summarize` | Lesson summary, key points, glossary |
| GET | `/learning-path` | Deterministic next-step path with reasons |
| GET | `/achievements` | Earned and locked badges with progress |
| GET | `/streak` | Current/longest streak and recent days |
| GET | `/leaderboard?period=` | Opt-in entries, self rank, weights |
| PUT | `/leaderboard/settings` | Enable/disable and choose display mode |
| GET | `/search?q=&type=` | Cross-feature search with counts |
| GET | `/search/recent` | Recent search terms |
| DELETE | `/search/recent` | Clear recent searches |
| GET | `/documents` | Learner's documents |
| POST | `/documents` | Upload document (base64 payload) |
| GET | `/documents/:documentId/download` | Authenticated file download |
| DELETE | `/documents/:documentId` | Delete document |
| GET | `/accessibility` | Persisted accessibility preferences |
| PUT | `/accessibility` | Save preferences (clamped server-side) |
| GET | `/feedback/courses` | Courses available for feedback |
| GET | `/feedback` | Learner's submitted feedback |
| POST | `/feedback` | Submit/update course feedback |
| GET | `/offline` | Offline manifest (enrolled reading lessons) |
| GET | `/offline/lessons/:lessonId` | Offline payload for one lesson |
| POST | `/offline/downloads` | Record a download |
| DELETE | `/offline/downloads` | Remove a download record |

Existing endpoints were extended, not replaced: `GET /api/v1/learner/lessons/:lessonId` now includes `transcript`, and lesson completion/position endpoints record activity days used by streaks and badges.
### 13.4 Behaviour and integration notes

**Planner and calendar.** Sessions store a local study date plus `startTime`/`endTime`. The server rejects overlapping sessions with `409 SCHEDULE_CONFLICT` and returns the conflicting rows; the UI asks for confirmation before re-submitting with `allowConflict`. Calendar events combine owned sessions, published assessment due dates for enrolled courses and assignment deadlines where the instructor schema exposes them. Agenda links point at real lesson, course or assessment routes; nothing is duplicated into a second calendar table.

**Notes.** Notes support an optional course link, tags and favourite state. Updates send the last known `updatedAt`; a concurrent edit returns `409 NOTE_CONFLICT` and the client offers to reload the server copy instead of overwriting it.

**Bookmarks and search.** `BookmarkButton` posts a stable resource descriptor (`{ bookmarkType, courseId, lessonId, resourceId }`) and reuses an existing row for the same resource. Global search runs one tenant-scoped query per feature area, caps each group, records the term in `learner_search_history`, and links directly to the owning route. Notes, bookmarks and practice sets are learner-private and never appear in another learner's results.

**Flashcards.** Scheduling follows a small SM-2 variant: `AGAIN` resets the interval, `HARD` grows it slowly, `GOOD` uses the normal interval and `EASY` adds an ease bonus. Reviews write `learner_flashcard_reviews` and update `due_at`; the study queue only returns cards due today. A deck can be scoped to one course, but no instructor content is modified.

**Practice Zone.** `QUICK` samples published questions from the learner's courses, `TOPIC` filters by course or assessment, `REVISION` clones questions the learner previously answered incorrectly, and `AI` starts a session from a generated set. Answers are graded and stored only in `learner_practice_questions`/`learner_practice_sessions`; practice never creates or modifies `assessment_attempts`, so it cannot affect a graded score. Correct option indexes are omitted from the session payload until a question is answered.

**Discussions.** Thread creation and reading require enrollment in the thread's course, checked server-side on every request. Authors can edit or delete their own thread/reply; learners can like and report content but cannot moderate. Reports are stored with a reason and status for staff review; no report auto-hides content.

**Advanced video and AI lesson panel.** `AdvancedVideoPlayer` wraps the existing video element and adds playback rate, ±10 s, mute/volume, picture-in-picture, fullscreen and keyboard control. Transcript timestamps parse `[hh:]mm:ss` lines and seek the player; transcript visibility also honours the accessibility preference. Timestamp bookmarks are stored per learner/lesson. `LessonAiPanel` calls the summarizer on demand, renders summary/key points/glossary and labels the output as AI-generated; if AI is not configured it shows an explicit unavailable state rather than fake content.

**AI tutor and AI practice.** The existing `aiService` is reused: the same provider configuration, timeout, grounding rules and `503 AI_NOT_CONFIGURED` behaviour apply. Phase 2 adds surfaces for practice generation and lesson summarisation, and the floating assistant resolves course/lesson/assessment context from the current route. Generated practice sets are persisted so a learner can reopen them; generation is never presented as an official assessment. The full assistant page keeps course-material citations as links.

**Personalised learning path.** The path is deterministic and derived from progress, next incomplete lessons and failed assessments. Steps carry `reason` text and a `link`; the response includes a server-written `coachNote` and a `cached` flag. The UI never claims the path is AI-generated.

**Achievements and streaks.** Badge definitions are seeded once. Earned rows are inserted when thresholds are met; progress toward locked badges is computed from the same real counts. Streaks use UTC activity days written by lesson completion, assessment submission and practice completion. A day is active only when recorded activity exists; the UI does not fill gaps.

**Leaderboard privacy.** Participation is off by default. Only opted-in learners appear. `NAME` shows first name plus last initial, `ANONYMOUS` shows a neutral label, and `CUSTOM` uses a validated display name (40 characters). Email and surname are never returned. Scores use published weights over lessons, courses, assessments, study minutes, practice and badges; the UI exposes the explanation and weights. Disabling participation removes the learner immediately.

**Offline learning.** `offlineStore.js` uses IndexedDB database `tetravate-learner-offline`. Reading lessons are cached by lesson id with course metadata, content and transcript. Completion and last-position actions attempted offline are queued as `COMPLETE_LESSON`/`SAVE_POSITION` and flushed on reconnect, window focus or from Settings. The server stores only a small download manifest so another device can see what was saved; the actual lesson content stays on the device. IndexedDB absence is detected and reported instead of silently failing.

**Documents.** Uploads are base64-encoded in the JSON request; the server raises the JSON limit to 8 MB for the learner API. Files are stored as bytea with a MIME type, size and original name. Download requires the owning learner and tenant; there is no public URL. Deletion removes the stored row only for its owner.

**Accessibility.** Preferences persist in `learner_accessibility_preferences` and are cached in `localStorage` (`tetravate_learner_a11y`) so the shell can apply them before the network responds. `AccessibilityProvider` listens for `learner:accessibility-updated`, applies font scale, letter/word spacing, high-contrast, reduced-motion and caption/transcript defaults through CSS variables and classes, and never edits the base palette. The settings panel writes through the API and applies immediately.

**Course feedback.** One feedback record is kept per learner and course; resubmitting updates it. Ratings are 1–5 and comments are optional. The feedback page lists only the learner's own submissions and the courses they are enrolled in.

### 13.5 Frontend integration

- `LearnerRoutes.jsx` keeps the original 13 routes and adds the 11 pages; `learner-experience.css` is imported after `learner.css` so every rule is additive.
- `Sidebar.jsx` adds a **Study tools** section for the new pages without touching Account navigation.
- `Header.jsx` mounts `GlobalSearch` and maps the new paths to human page labels.
- `DashboardPage.jsx` adds `EngagementStrip` (streak, achievements, leaderboard) and `StudyPlannerWidget` above the existing stat grid and continue-learning card.
- `SettingsPage.jsx` adds Accessibility and Offline learning cards; `LearnerLayout.jsx` mounts `AccessibilityProvider` so preferences apply across the shell.
- `LearningSpacePage.jsx` replaces the plain video element with `AdvancedVideoPlayer`, adds lesson bookmarks, offline saving and `LessonAiPanel`, and preserves the existing completion flow.
- `RecommendationsPage.jsx` adds `LearningPathPanel`; `CourseDetailPage.jsx` adds a course bookmark and a feedback link.
- Deep links are supported: `/learner/notes?note=`, `/learner/flashcards?deck=`, `/learner/discussions?thread=`, `/learner/practice?aiSet=` and the assistant's `?courseId=`.

### 13.6 Verification performed

- All 64 learner frontend JavaScript/JSX files parsed successfully with `@babel/parser` (JSX plugin), including the 11 new pages and 11 new components.
- All 28 changed/new backend JavaScript files pass `node --check`.
- Every `learnerApi.*` call used by the learner module resolves to a defined client method (83 used, 107 exported).
- The new PostgreSQL and SQLite schemas were audited for the SQLite demo dialect (no `FILTER`, `DISTINCT ON`, `INTERVAL`, casts, `NOW()` or partial `ON CONFLICT` clauses in the SQLite script) and for the additive contract (no `DROP TABLE`, no data truncation).
- `npm run build` could not be executed in this environment because the sandbox blocks esbuild's child process (`spawn EPERM`). This is an environment limitation, not a code error; run `npm run build` and a live PostgreSQL smoke test in CI or a normal workstation before release.
