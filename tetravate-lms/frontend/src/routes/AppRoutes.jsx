import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardPage } from '../pages/DashboardPage';
import { CoursesPage } from '../pages/CoursesPage';
import { OrganizationsPage } from '../pages/OrganizationsPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterOrganizationPage } from '../pages/RegisterOrganizationPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { InstructorRoutes } from '../modules/instructor/routes/InstructorRoutes';
import { LearnerRoutes } from '../modules/learner/routes/LearnerRoutes';
import { OrganizationModule } from '../modules/organization';
import { PlatformAdminModule } from '../modules/platform-admin';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/organizations" element={<OrganizationsPage />} />
      <Route path="/organization/*" element={<OrganizationModule />} />
      <Route path="/platform-admin/*" element={<PlatformAdminModule />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterOrganizationPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/instructor/*" element={<InstructorRoutes />} />
      <Route path="/learner/*" element={<LearnerRoutes />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
