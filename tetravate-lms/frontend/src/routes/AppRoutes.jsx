import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from '../pages/LandingPage';
import { DashboardPage } from '../pages/DashboardPage';
import { CoursesPage } from '../pages/CoursesPage';
import { OrganizationsPage } from '../pages/OrganizationsPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterOrganizationPage } from '../pages/RegisterOrganizationPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RequireRole } from '../components/RequireRole';
import { InstructorRoutes } from '../modules/instructor/routes/InstructorRoutes';
import { LearnerRoutes } from '../modules/learner/routes/LearnerRoutes';
import { OrganizationModule } from '../modules/organization';
import { PlatformAdminModule } from '../modules/platform-admin';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/platform-status" element={<DashboardPage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/organizations" element={<OrganizationsPage />} />
      <Route
        path="/organization/*"
        element={
          <RequireRole allowedRoles={['ORG_ADMIN', 'PLATFORM_ADMIN']} portalName="Organization Admin Portal">
            <OrganizationModule />
          </RequireRole>
        }
      />
      <Route
        path="/platform-admin/*"
        element={
          <RequireRole allowedRoles={['PLATFORM_ADMIN']} portalName="Platform Admin Portal">
            <PlatformAdminModule />
          </RequireRole>
        }
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterOrganizationPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/instructor/*" element={<InstructorRoutes />} />
      <Route path="/learner/*" element={<LearnerRoutes />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
