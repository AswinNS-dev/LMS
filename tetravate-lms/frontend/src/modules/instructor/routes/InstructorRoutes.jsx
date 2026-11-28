import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { InstructorRoute } from '../components/shared/InstructorRoute';
import { InstructorLayout } from '../components/shared/InstructorLayout';
import { Dashboard } from '../pages/Dashboard';
import { MyCourses } from '../pages/MyCourses';
import { CourseDetails } from '../pages/CourseDetails';
import { CourseContent } from '../pages/CourseContent';
import { MyLearners } from '../pages/MyLearners';
import { LearnerDetails } from '../pages/LearnerDetails';
import { MyAssignments } from '../pages/MyAssignments';
import { AssignmentDetails } from '../pages/AssignmentDetails';
import { AssignmentSubmissions } from '../pages/AssignmentSubmissions';
import { SubmissionDetails } from '../pages/SubmissionDetails';
import { Grading } from '../pages/Grading';
import { Quizzes } from '../pages/Quizzes';
import { QuizDetails } from '../pages/QuizDetails';
import { QuestionBuilder } from '../pages/QuestionBuilder';
import { QuestionBank } from '../pages/QuestionBank';
import { QuizAttempts } from '../pages/QuizAttempts';
import { QuizResults } from '../pages/QuizResults';
import { AssessmentGrading } from '../pages/AssessmentGrading';
import { AttemptDetails } from '../pages/AttemptDetails';
import { Schedule } from '../pages/Schedule';
import { ClassDetails } from '../pages/ClassDetails';
import { Attendance } from '../pages/Attendance';
import { MarkAttendance } from '../pages/MarkAttendance';
import { AttendanceHistory } from '../pages/AttendanceHistory';
import { LearnerAttendanceDetails } from '../pages/LearnerAttendanceDetails';
import { Announcements } from '../pages/Announcements';
import { AnnouncementDetails } from '../pages/AnnouncementDetails';
import { Analytics } from '../pages/Analytics';
import { Reports } from '../pages/Reports';
import { MyProfile } from '../pages/MyProfile';
import { Settings } from '../pages/Settings';
import { Phase1PlaceholderPage } from '../pages/Phase1PlaceholderPage';

export function InstructorRoutes() {
  return (
    <Routes>
      <Route
        element={
          <InstructorRoute>
            <InstructorLayout />
          </InstructorRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="courses" element={<MyCourses />} />
        <Route path="courses/:courseId" element={<CourseDetails />} />
        <Route path="courses/:courseId/content" element={<CourseContent />} />
        <Route path="content" element={<CourseContent />} />
        <Route path="learners" element={<MyLearners />} />
        <Route path="learners/:learnerId" element={<LearnerDetails />} />
        <Route path="assignments" element={<MyAssignments />} />
        <Route path="assignments/:assignmentId" element={<AssignmentDetails />} />
        <Route path="assignments/:assignmentId/submissions" element={<AssignmentSubmissions />} />
        <Route path="submissions/:submissionId" element={<SubmissionDetails />} />
        <Route path="assessments" element={<Quizzes />} />
        <Route path="assessments/question-bank" element={<QuestionBank />} />
        <Route path="assessments/grading" element={<AssessmentGrading />} />
        <Route path="assessments/:quizId" element={<QuizDetails />} />
        <Route path="assessments/:quizId/questions" element={<QuestionBuilder />} />
        <Route path="assessments/:quizId/attempts" element={<QuizAttempts />} />
        <Route path="assessments/:quizId/results" element={<QuizResults />} />
        <Route path="attempts/:attemptId" element={<AttemptDetails />} />
        <Route path="grading" element={<Grading />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="classes/:classId" element={<ClassDetails />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="attendance/mark" element={<MarkAttendance />} />
        <Route path="attendance/history" element={<AttendanceHistory />} />
        <Route path="attendance/learners/:learnerId" element={<LearnerAttendanceDetails />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="announcements/:announcementId" element={<AnnouncementDetails />} />
        <Route
          path="messages"
          element={
            <Phase1PlaceholderPage
              title="Messages"
              phase="Scheduled: Phase 9"
              description="Instructor-to-learner messaging will be implemented in Phase 9."
            />
          }
        />
        <Route path="analytics" element={<Analytics />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/instructor" replace />} />
      </Route>
    </Routes>
  );
}
