# M09 & M10 — Assessment Management & Evaluation / Grading

**LLD Reference:** `M09-Assessment_Management` & `M10-Evaluation_Grading`  
**Current Phase:** Complete (Production V1.0)

---

## M09 — Assessment & Assignment Management
- **Instructor:**
  - `MyAssignments.jsx`, `AssignmentDetails.jsx`: Create and publish course assignments with due dates and max marks (`004_instructor_assignments.sql`).
  - `Quizzes.jsx`, `QuizDetails.jsx`: Configure timed quizzes, passing scores, and attempt limits (`005_instructor_assessments.sql`).
  - `QuestionBuilder.jsx`, `QuestionBank.jsx`: Author and reuse MCQ / True-False questions with explanations.
- **Learner:**
  - `AssessmentsPage.jsx`, `AssessmentDetailPage.jsx`: Take timed assessments with persistent local answer recovery and server-enforced expiry.

## M10 — Evaluation & Grading
- **Instructor:**
  - `AssignmentSubmissions.jsx`, `SubmissionDetails.jsx`, `Grading.jsx`: Review learner submissions, award marks, and write feedback.
  - `QuizAttempts.jsx`, `QuizResults.jsx`, `AssessmentGrading.jsx`, `AttemptDetails.jsx`: Review attempt breakdowns and scores.
- **Learner:**
  - Server-side auto-grading (`POST /api/v1/learner/assessments/:assessmentId/attempts/:attemptId/submit`) and question-by-question answer review.
  - `CertificatesPage.jsx`: Automated certificate issuance upon course completion.
