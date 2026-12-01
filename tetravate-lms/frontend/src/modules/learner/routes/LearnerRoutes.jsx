import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireLearner } from '../components/RequireLearner';
import { LearnerLayout } from '../layouts/LearnerLayout';
import { DashboardPage } from '../pages/DashboardPage';
import { CoursesPage } from '../pages/CoursesPage';
import { CourseDetailPage } from '../pages/CourseDetailPage';
import { LearningSpacePage } from '../pages/LearningSpacePage';
import { AssessmentsPage } from '../pages/AssessmentsPage';
import { AssessmentDetailPage } from '../pages/AssessmentDetailPage';
import { InstructorQuizPage } from '../pages/InstructorQuizPage';
import { ProgressPage } from '../pages/ProgressPage';
import { RecommendationsPage } from '../pages/RecommendationsPage';
import { AiAssistantPage } from '../pages/AiAssistantPage';
import { CertificatesPage } from '../pages/CertificatesPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { SettingsPage } from '../pages/SettingsPage';
import '../styles/learner.css';

export function LearnerRoutes() {
  return (
    <Routes>
      <Route
        element={
          <RequireLearner>
            <LearnerLayout />
          </RequireLearner>
        }
      >
        <Route index element={<Navigate to="/learner/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="courses" element={<CoursesPage />} />
        <Route path="courses/:courseId" element={<CourseDetailPage />} />
        <Route path="courses/:courseId/learn/:lessonId" element={<LearningSpacePage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:assessmentId" element={<AssessmentDetailPage />} />
        <Route path="quizzes/:quizId" element={<InstructorQuizPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="recommendations" element={<RecommendationsPage />} />
        <Route path="ai-assistant" element={<AiAssistantPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/learner/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
