# M05–M08 — Courses, Content, Enrollments & Learning Progress

**LLD Reference:** `M05-Course_Management`, `M06-Learning_Content_Management`, `M07-Enrollment_Management`, `M08-Learning_Progress_Management`  
**Current Phase:** Complete (Production V1.0)

---

## M05 — Course Management
- **Org Admin:** `CourseManagement.jsx` (create, publish, archive courses; `CourseCreationWizard.jsx`, `CourseDetailModal.jsx`).
- **Instructor:** `MyCourses.jsx`, `CourseDetails.jsx`.
- **Learner:** `CoursesPage.jsx` (searchable enrolled catalog), `CourseDetailPage.jsx`.
- **Backend:** `courseRoutes.js`, `instructorCourseController.js`, `learnerController.js`.

## M06 — Learning Content Management
- **Instructor:** `CourseContent.jsx` (manage ordered modules and video/document/text lessons).
- **Learner:** `LearningSpacePage.jsx` (distraction-free player with video resume position, document downloads, and rich text lessons).
- **Database:** `course_modules`, `lessons`, `lesson_resources` (`003_learner_module.sql`).

## M07 — Enrollment Management
- **Org Admin:** `EnrollmentManagement.jsx` (approve/reject pending enrollments, manage active enrollments).
- **Backend:** `enrollmentRoutes.js` (`/api/v1/enrollments/me`, `POST /api/v1/enrollments`), tenant-verified via `courseModel.findByIdAndOrganization`.

## M08 — Learning Progress & Teaching Operations
- **Learner:** `ProgressPage.jsx`, `DashboardPage.jsx` (real-time lesson completion & progress bars).
- **Instructor *(Extended beyond LLD)*:** `Schedule.jsx`, `ClassDetails.jsx`, `Attendance.jsx`, `MarkAttendance.jsx`, `AttendanceHistory.jsx`, `LearnerAttendanceDetails.jsx`, `Announcements.jsx`, `AnnouncementDetails.jsx`.
- **Database:** `lesson_progress`, `006_instructor_teaching_operations.sql`.
