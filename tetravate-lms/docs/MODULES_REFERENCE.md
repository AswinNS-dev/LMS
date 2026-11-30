# TETRAVATE LMS V1.0 — Complete Module & Page Reference

This document details every module in **TETRAVATE LMS**, its current implementation phase, what it does, every page under each module, and demo credentials for local testing.

---

## 1. Public & Authentication Pages

**Current Phase:** Complete (V1.0 Foundation)  
**Purpose:** Provides the public LMS storefront, course catalog discovery, authentication, and organization onboarding. Upon sign-in, users are automatically redirected to their role-authorized portal.

| Page | File | Route | What It Does |
| --- | --- | --- | --- |
| **Landing Page** | `frontend/src/pages/LandingPage.jsx` | `/` | Real-world LMS homepage with hero banner, value pillars, featured course catalog, and all 15 LMS capabilities (`M01–M15`). |
| **Courses Catalog** | `frontend/src/pages/CoursesPage.jsx` | `/courses` | Displays available courses and allows authorized instructors/admins to create new courses. |
| **Sign In** | `frontend/src/pages/LoginPage.jsx` | `/login` | Email/password login with validation, role-based redirect, and clickable Demo Credentials. |
| **Register Organization** | `frontend/src/pages/RegisterOrganizationPage.jsx` | `/register` | Creates a new tenant organization workspace and its initial `ORG_ADMIN` account. |
| **Forgot Password** | `frontend/src/pages/ForgotPasswordPage.jsx` | `/forgot-password` | Password recovery request flow. |
| **System Diagnostics** | `frontend/src/pages/DashboardPage.jsx` | `/platform-status` | Internal developer view for API health and folder hierarchy (not linked in main user navbar). |

---

## 2. Platform Admin Module (`PLATFORM_ADMIN`)

**Location:** `frontend/src/modules/platform-admin/`  
**Route Prefix:** `/platform-admin/*` (protected by `RequireRole(['PLATFORM_ADMIN'])`)  
**Current Phase:** Complete (UI + Backend API + Schema `008_platform_admin_module.sql`)  
**Purpose:** Global multi-tenant governance across all organizations, users, courses, subscriptions, and audit trails.

| Page | File | What It Does |
| --- | --- | --- |
| **Platform Dashboard** | `PlatformDashboard.jsx` | Global KPIs (organizations, active users, courses, revenue), system trends, and quick actions. |
| **Organization Management** | `OrganizationManagement.jsx` | Create, activate/suspend, search, and filter tenant organizations. |
| **Organization Detail** | `OrganizationDetailPage.jsx` | Inspect a single tenant's profile, subscription, user counts, and courses. |
| **User Management** | `UserManagement.jsx` | Manage users across all organizations, assign roles, and trigger password resets. |
| **User Profile** | `UserProfilePage.jsx` | View and manage an individual user's account details and status. |
| **Course Oversight** | `CourseOversight.jsx` | Review, monitor, and moderate courses across all tenant organizations. |
| **Course Detail** | `CourseDetailPage.jsx` | Inspect course metadata, instructor, enrollment metrics, and status. |
| **Subscription Management** | `SubscriptionManagement.jsx` | Manage subscription plans (`Starter`, `Growth`, `Enterprise`) and assign plans to organizations. |
| **Analytics & Reports** | `AnalyticsReports.jsx` | Platform-wide usage, enrollment, and growth reports. |
| **Audit Logs** | `AuditLogs.jsx` | Immutable security and administrative action audit trail. |
| **Notifications** | `NotificationsPage.jsx` | Global platform alerts and administrative notifications. |
| **Platform Settings** | `PlatformSettings.jsx` | Configure global general, appearance, security, and registration settings. |
| **Admin Profile** | `AdminProfilePage.jsx` | Manage the signed-in Platform Admin's profile. |

---

## 3. Organization Admin Module (`ORG_ADMIN`)

**Location:** `frontend/src/modules/organization/`  
**Route Prefix:** `/organization/*` (protected by `RequireRole(['ORG_ADMIN', 'PLATFORM_ADMIN'])`)  
**Current Phase:** Complete (UI + Backend API + Schema `007_organization_module_extensions.sql`)  
**Purpose:** Tenant-scoped administration for managing an organization's users, instructors, learners, courses, batches, enrollments, and branding. Defines the **master color palette** (`#1E3A8A`, `#2563EB`, `#F4F6F9`, `#FFFFFF`) used across the entire LMS.

| Page | File | What It Does |
| --- | --- | --- |
| **Organization Dashboard** | `OrganizationDashboard.jsx` | Tenant KPIs, enrollment trends, learner progress charts, pending approvals, and activity feed. |
| **User Management** | `UserManagement.jsx` | Invite, filter, edit, and manage all users within the organization. |
| **User Profile** | `UserProfilePage.jsx` | Detailed view of an organization user's role, status, and activity. |
| **Instructor Management** | `InstructorManagement.jsx` | Manage instructors and their assigned courses/batches. |
| **Instructor Profile** | `InstructorProfilePage.jsx` | Detailed instructor profile, assigned courses, and teaching load. |
| **Learner Management** | `LearnerManagement.jsx` | Manage learners, enrollments, and progress overview. |
| **Learner Profile** | `LearnerProfilePage.jsx` | Individual learner's enrolled courses, progress, and batch history. |
| **Course Management** | `CourseManagement.jsx` | Create, edit, publish, and archive organization courses. |
| **Batch Management** | `BatchManagement.jsx` | Create and manage cohorts/batches, assign instructors, and enroll learners. |
| **Batch Details** | `BatchDetailsPage.jsx` | View batch roster, schedule, instructor, and completion metrics. |
| **Enrollment Management** | `EnrollmentManagement.jsx` | Approve/reject pending enrollment requests and manage active enrollments. |
| **Reports & Analytics** | `ReportsAnalytics.jsx` | Organization-level completion rates, course performance, and exportable reports. |
| **Announcements** | `Announcements.jsx` | Publish and manage organization-wide announcements. |
| **Organization Settings** | `OrganizationSettings.jsx` | Configure tenant branding, domain, theme, and organization preferences. |
| **Profile Settings** | `ProfileSettings.jsx` | Manage the signed-in Org Admin's personal profile and preferences. |

---

## 4. Instructor Module (`INSTRUCTOR`)

**Location:** `frontend/src/modules/instructor/`  
**Route Prefix:** `/instructor/*` (protected by `InstructorRoute`)  
**Current Phase:** Phase 1–8 Complete (UI + Backend API + Schemas `004`–`006`); Messaging (`Phase 9`) is a planned placeholder.  
**Purpose:** Enables instructors to author curriculum, manage assignments and quizzes, grade submissions, mark attendance, and analyze learner performance.

| Page | File | What It Does |
| --- | --- | --- |
| **Dashboard** | `Dashboard.jsx` | Instructor overview: assigned courses, upcoming classes, pending grading, and learner stats. |
| **My Courses** | `MyCourses.jsx` | List of courses assigned to the instructor. |
| **Course Details** | `CourseDetails.jsx` | Overview of a specific course, enrolled learners, and quick links. |
| **Course Content** | `CourseContent.jsx` | Build and organize course modules and lessons (video, document, text). |
| **My Learners** | `MyLearners.jsx` | View learners enrolled across the instructor's courses. |
| **Learner Details** | `LearnerDetails.jsx` | Inspect an individual learner's progress, submissions, and attendance. |
| **My Assignments** | `MyAssignments.jsx` | Create and manage course assignments. |
| **Assignment Details** | `AssignmentDetails.jsx` | View assignment instructions, due date, and marks configuration. |
| **Assignment Submissions** | `AssignmentSubmissions.jsx` | List all learner submissions for an assignment. |
| **Submission Details** | `SubmissionDetails.jsx` | Review a learner's submission, enter marks, and provide feedback. |
| **Grading** | `Grading.jsx` | Unified grading queue across assignments and assessments. |
| **Quizzes / Assessments** | `Quizzes.jsx` | Create and manage timed quizzes and exams. |
| **Quiz Details** | `QuizDetails.jsx` | View quiz settings, passing score, attempt limits, and availability. |
| **Question Builder** | `QuestionBuilder.jsx` | Add and edit MCQ/True-False questions for a quiz. |
| **Question Bank** | `QuestionBank.jsx` | Reusable repository of assessment questions. |
| **Quiz Attempts** | `QuizAttempts.jsx` | View all learner attempts for a quiz. |
| **Quiz Results** | `QuizResults.jsx` | Summary of scores and pass/fail distribution for a quiz. |
| **Assessment Grading** | `AssessmentGrading.jsx` | Grade and review assessment responses. |
| **Attempt Details** | `AttemptDetails.jsx` | Question-by-question breakdown of a specific learner attempt. |
| **Schedule** | `Schedule.jsx` | Manage scheduled live/in-person class sessions. |
| **Class Details** | `ClassDetails.jsx` | View details and roster for a scheduled class session. |
| **Attendance** | `Attendance.jsx` | Attendance overview across classes. |
| **Mark Attendance** | `MarkAttendance.jsx` | Record learner attendance (`Present`, `Absent`, `Late`) for a session. |
| **Attendance History** | `AttendanceHistory.jsx` | Historical attendance records by class. |
| **Learner Attendance Details** | `LearnerAttendanceDetails.jsx` | Attendance history for a specific learner. |
| **Announcements** | `Announcements.jsx` | Post and manage course announcements. |
| **Announcement Details** | `AnnouncementDetails.jsx` | View full announcement content and metadata. |
| **Messages (Placeholder)** | `Phase1PlaceholderPage.jsx` | Scheduled for Phase 9 (instructor-to-learner messaging). |
| **Analytics** | `Analytics.jsx` | Course engagement, completion, and assessment analytics. |
| **Reports** | `Reports.jsx` | Generate and review teaching performance reports. |
| **My Profile** | `MyProfile.jsx` | View and edit instructor profile details. |
| **Settings** | `Settings.jsx` | Instructor workspace preferences and theme settings. |

---

## 5. Learner Module (`LEARNER`)

**Location:** `frontend/src/modules/learner/`  
**Route Prefix:** `/learner/*` (protected by `RequireLearner`)  
**Current Phase:** Complete (UI + Backend API + Schema `003_learner_module.sql`)  
**Purpose:** Provides enrolled learners with a focused workspace to study courses, take timed assessments, track progress, earn certificates, and use the AI learning assistant.

| Page | File | What It Does |
| --- | --- | --- |
| **Dashboard** | `DashboardPage.jsx` | Enrolled courses, next lesson to resume, upcoming assessments, notifications, and recommendations. |
| **My Courses** | `CoursesPage.jsx` | Searchable catalog of enrolled courses with `All` / `In Progress` / `Completed` filters. |
| **Course Detail** | `CourseDetailPage.jsx` | Course overview, progress bar, and expandable module/lesson curriculum. |
| **Learning Space** | `LearningSpacePage.jsx` | Distraction-free lesson player (video, document, text) with resume position and completion tracking. |
| **Assessments** | `AssessmentsPage.jsx` | Available and completed assessments for enrolled courses. |
| **Assessment Detail** | `AssessmentDetailPage.jsx` | Assessment instructions, live timed exam runner, and graded answer review. |
| **Progress** | `ProgressPage.jsx` | Detailed course completion, assessment scores, and recent learning activity. |
| **Recommendations** | `RecommendationsPage.jsx` | Deterministic next-step recommendations based on incomplete lessons and failed assessments. |
| **AI Assistant** | `AiAssistantPage.jsx` | AI-powered study assistant and course-material keyword search. |
| **Certificates** | `CertificatesPage.jsx` | View earned certificates, certificate numbers, status, and download links. |
| **Notifications** | `NotificationsPage.jsx` | In-app notifications for enrollments and issued certificates with read/unread filters. |
| **Profile** | `ProfilePage.jsx` | View and update learner first/last name. |
| **Settings** | `SettingsPage.jsx` | Persist light/dark theme and notification preferences. |

---

## 6. Demo Credentials (Development & QA)

Run the development seed script after applying schemas `001`–`008`:

```bash
node database/seed/dev_seed_qa.mjs
```

| Role | Email | Password | Organization |
| --- | --- | --- | --- |
| **Organization Admin** | `admin1@tetravate.local` | `Tetravate@123` | Tetravate Academy |
| **Instructor** | `instructor1a@tetravate.local` | `Tetravate@123` | Tetravate Academy |
| **Learner** | `learner1a@tetravate.local` | `Tetravate@123` | Tetravate Academy |
| **Learner (Demo Seed `004`)** | `learner@tetravate.local` | `Learner@12345` | Tetravate Academy |
| **Instructor (Demo Seed `004`)** | `instructor@tetravate.local` | `Learner@12345` | Tetravate Academy |
