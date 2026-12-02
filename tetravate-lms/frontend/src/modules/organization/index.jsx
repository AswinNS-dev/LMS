import React from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './styles/organization.css';

// Hooks
import { useAuth } from '../../hooks/useAuth';
import { useOrganizationData } from './hooks/useOrganizationData';
import { useOrganizationTheme } from './hooks/useOrganizationTheme';
import { useOrganizationTenant } from './hooks/useOrganizationTenant';

// Layout
import { OrganizationLayout } from './components/layout/OrganizationLayout';

// Pages
import { OrganizationDashboard } from './pages/OrganizationDashboard';
import { UserManagement } from './pages/UserManagement';
import { InstructorManagement } from './pages/InstructorManagement';
import { LearnerManagement } from './pages/LearnerManagement';
import { CourseManagement } from './pages/CourseManagement';
import { BatchManagement } from './pages/BatchManagement';
import { EnrollmentManagement } from './pages/EnrollmentManagement';
import { ReportsAnalytics } from './pages/ReportsAnalytics';
import { AcademicCalendar } from './pages/AcademicCalendar';
import { CertificateManagement } from './pages/CertificateManagement';
import { Announcements } from './pages/Announcements';
import { OrganizationSettings } from './pages/OrganizationSettings';
import { ProfileSettings } from './pages/ProfileSettings';
import { UserProfilePage } from './pages/UserProfilePage';
import { InstructorProfilePage } from './pages/InstructorProfilePage';
import { LearnerProfilePage } from './pages/LearnerProfilePage';
import { BatchDetailsPage } from './pages/BatchDetailsPage';

// Routes & Constants
export { organizationRoutes, ORGANIZATION_PATHS } from './routes';
export * from './constants/designTokens';
export * from './constants/organizationConstants';
export * from './constants/navigationItems';

/**
 * TETRAVATE LMS - Complete Organization Admin Module Entry Point
 * Full React Router DOM 6 Multi-Page Architecture.
 */
export const OrganizationModule = () => {
  const auth = useAuth();
  const data = useOrganizationData();
  const themeState = useOrganizationTheme();
  const tenantState = useOrganizationTenant(data.orgSettings);
  const navigate = useNavigate();

  const handleSignOut = () => {
    if (auth?.logout) auth.logout();
    navigate('/login', { replace: true });
  };

  const handleQuickSearch = (query) => {
    navigate('/organization/users');
    data.showToast(`Showing search results for "${query}"`);
  };

  const handleCopyHex = (hex) => {
    const el = document.createElement('input');
    el.value = hex;
    document.body.appendChild(el);
    el.select();
    try {
      document.execCommand('copy');
      data.showToast(`Copied ${hex} to clipboard`);
    } catch {
      data.showToast(`Hex: ${hex}`);
    }
    document.body.removeChild(el);
  };

  const badgeCounts = {
    usersCount: data.users.length,
    instructorsCount: data.instructors.length,
    learnersCount: data.learners.length,
    coursesCount: data.courses.length,
    batchesCount: data.batches.length,
    pendingEnrollmentsCount: data.pendingEnrollments.length,
    announcementsCount: data.announcements.length,
  };

  return (
    <Routes>
      {/* Organization Admin Shared Shell Route */}
      <Route
        element={
          <OrganizationLayout
            theme={themeState.theme}
            onToggleTheme={themeState.toggleTheme}
            tenant={tenantState.tenant}
            adminProfile={data.adminProfile}
            badgeCounts={badgeCounts}
            toast={data.toast}
            onHideToast={data.hideToast}
            onQuickSearch={handleQuickSearch}
            onCopyHex={handleCopyHex}
            onSignOut={handleSignOut}
          />
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <OrganizationDashboard
              data={data}
              tenant={tenantState.tenant}
            />
          }
        />
        <Route
          path="users"
          element={<UserManagement data={data} />}
        />
        <Route
          path="users/:id"
          element={<UserProfilePage data={data} />}
        />
        <Route
          path="instructors"
          element={<InstructorManagement data={data} />}
        />
        <Route
          path="instructors/:id"
          element={<InstructorProfilePage data={data} />}
        />
        <Route
          path="learners"
          element={<LearnerManagement data={data} />}
        />
        <Route
          path="learners/:id"
          element={<LearnerProfilePage data={data} />}
        />
        <Route
          path="courses"
          element={<CourseManagement data={data} />}
        />
        <Route
          path="batches"
          element={<BatchManagement data={data} />}
        />
        <Route
          path="batches/:id"
          element={<BatchDetailsPage data={data} />}
        />
        <Route
          path="enrollments"
          element={<EnrollmentManagement data={data} />}
        />
        <Route
          path="reports"
          element={<ReportsAnalytics data={data} />}
        />
        <Route
          path="academic-calendar"
          element={<AcademicCalendar data={data} />}
        />
        <Route
          path="certificates"
          element={<CertificateManagement data={data} />}
        />
        <Route
          path="announcements"
          element={<Announcements data={data} />}
        />
        <Route
          path="settings"
          element={
            <OrganizationSettings
              data={data}
              tenantState={tenantState}
            />
          }
        />
        <Route
          path="profile"
          element={<ProfileSettings data={data} />}
        />
        {/* Fallback to Dashboard */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
};

export default OrganizationModule;
