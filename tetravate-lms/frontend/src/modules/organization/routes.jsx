import React from 'react';
import OrganizationDashboard from './pages/OrganizationDashboard';
import UserManagement from './pages/UserManagement';
import InstructorManagement from './pages/InstructorManagement';
import LearnerManagement from './pages/LearnerManagement';
import CourseManagement from './pages/CourseManagement';
import BatchManagement from './pages/BatchManagement';
import EnrollmentManagement from './pages/EnrollmentManagement';
import ReportsAnalytics from './pages/ReportsAnalytics';
import AcademicCalendar from './pages/AcademicCalendar';
import CertificateManagement from './pages/CertificateManagement';
import Announcements from './pages/Announcements';
import OrganizationSettings from './pages/OrganizationSettings';
import ProfileSettings from './pages/ProfileSettings';
import UserProfilePage from './pages/UserProfilePage';
import InstructorProfilePage from './pages/InstructorProfilePage';
import LearnerProfilePage from './pages/LearnerProfilePage';
import BatchDetailsPage from './pages/BatchDetailsPage';

export const ORGANIZATION_PATHS = {
  ROOT: '/organization',
  DASHBOARD: '/organization/dashboard',
  USERS: '/organization/users',
  USER_PROFILE: '/organization/users/:id',
  INSTRUCTORS: '/organization/instructors',
  INSTRUCTOR_PROFILE: '/organization/instructors/:id',
  LEARNERS: '/organization/learners',
  LEARNER_PROFILE: '/organization/learners/:id',
  COURSES: '/organization/courses',
  BATCHES: '/organization/batches',
  BATCH_DETAILS: '/organization/batches/:id',
  ENROLLMENTS: '/organization/enrollments',
  REPORTS: '/organization/reports',
  ACADEMIC_CALENDAR: '/organization/academic-calendar',
  CERTIFICATES: '/organization/certificates',
  ANNOUNCEMENTS: '/organization/announcements',
  SETTINGS: '/organization/settings',
  PROFILE: '/organization/profile',
};

/**
 * Standard React Router DOM 6 Route Objects
 * Ready to be imported and mounted by the main application router.
 */
export const organizationRoutes = [
  {
    path: 'dashboard',
    element: <OrganizationDashboard />,
    title: 'Dashboard Overview',
  },
  {
    path: 'users',
    element: <UserManagement />,
    title: 'User Management',
  },
  {
    path: 'users/:id',
    element: <UserProfilePage />,
    title: 'User Profile Details',
  },
  {
    path: 'instructors',
    element: <InstructorManagement />,
    title: 'Instructor Management',
  },
  {
    path: 'instructors/:id',
    element: <InstructorProfilePage />,
    title: 'Instructor Profile Details',
  },
  {
    path: 'learners',
    element: <LearnerManagement />,
    title: 'Learner Management',
  },
  {
    path: 'learners/:id',
    element: <LearnerProfilePage />,
    title: 'Learner Profile Details',
  },
  {
    path: 'courses',
    element: <CourseManagement />,
    title: 'Course Management',
  },
  {
    path: 'batches',
    element: <BatchManagement />,
    title: 'Batch Management',
  },
  {
    path: 'batches/:id',
    element: <BatchDetailsPage />,
    title: 'Batch Details',
  },
  {
    path: 'enrollments',
    element: <EnrollmentManagement />,
    title: 'Enrollment Management',
  },
  {
    path: 'reports',
    element: <ReportsAnalytics />,
    title: 'Reports & Analytics',
  },
  {
    path: 'academic-calendar',
    element: <AcademicCalendar />,
    title: 'Academic Calendar',
  },
  {
    path: 'certificates',
    element: <CertificateManagement />,
    title: 'Certificate Management',
  },
  {
    path: 'announcements',
    element: <Announcements />,
    title: 'Announcements',
  },
  {
    path: 'settings',
    element: <OrganizationSettings />,
    title: 'Organization Settings',
  },
  {
    path: 'profile',
    element: <ProfileSettings />,
    title: 'Profile Settings',
  },
];

export default organizationRoutes;
