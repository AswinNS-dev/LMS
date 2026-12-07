import React, { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { InstructorSidebar, INSTRUCTOR_NAV_SECTIONS } from './InstructorSidebar';
import { InstructorHeader } from './InstructorHeader';
import '../../styles/instructor.css';

const SIDEBAR_STORAGE_KEY = 'inst_sidebar_collapsed';

const ROUTE_META_MATCHERS = [
  {
    pattern: /^\/instructor\/?$/,
    title: 'Dashboard',
    breadcrumbs: [],
  },
  {
    pattern: /^\/instructor\/notifications\/?$/,
    title: 'Notifications',
    breadcrumbs: [{ label: 'Notifications' }],
  },
  {
    pattern: /^\/instructor\/courses\/[^/]+\/content\/?$/,
    title: 'Course Content',
    breadcrumbs: [
      { label: 'My Courses', to: '/instructor/courses' },
      { label: 'Course Content' },
    ],
  },
  {
    pattern: /^\/instructor\/courses\/[^/]+\/?$/,
    title: 'Course Details',
    breadcrumbs: [
      { label: 'My Courses', to: '/instructor/courses' },
      { label: 'Course Details' },
    ],
  },
  {
    pattern: /^\/instructor\/learners\/[^/]+\/?$/,
    title: 'Learner Details',
    breadcrumbs: [
      { label: 'My Learners', to: '/instructor/learners' },
      { label: 'Learner Details' },
    ],
  },
  {
    pattern: /^\/instructor\/assignments\/[^/]+\/submissions\/?$/,
    title: 'Assignment Submissions',
    breadcrumbs: [
      { label: 'Assignments', to: '/instructor/assignments' },
      { label: 'Submissions' },
    ],
  },
  {
    pattern: /^\/instructor\/assignments\/[^/]+\/?$/,
    title: 'Assignment Details',
    breadcrumbs: [
      { label: 'Assignments', to: '/instructor/assignments' },
      { label: 'Assignment Details' },
    ],
  },
  {
    pattern: /^\/instructor\/submissions\/[^/]+\/?$/,
    title: 'Submission Evaluation',
    breadcrumbs: [
      { label: 'Grading', to: '/instructor/grading' },
      { label: 'Submission Evaluation' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/question-bank\/?$/,
    title: 'Question Bank',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Question Bank' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/grading\/?$/,
    title: 'Assessment Grading',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Grading Queue' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/[^/]+\/questions\/?$/,
    title: 'Question Builder',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Questions' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/[^/]+\/attempts\/?$/,
    title: 'Quiz Attempts',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Attempts' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/[^/]+\/results\/?$/,
    title: 'Quiz Results',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Results' },
    ],
  },
  {
    pattern: /^\/instructor\/assessments\/[^/]+\/?$/,
    title: 'Quiz Details',
    breadcrumbs: [
      { label: 'Quizzes & Tests', to: '/instructor/assessments' },
      { label: 'Quiz Details' },
    ],
  },
  {
    pattern: /^\/instructor\/attempts\/[^/]+\/?$/,
    title: 'Attempt Evaluation',
    breadcrumbs: [
      { label: 'Assessment Grading', to: '/instructor/assessments/grading' },
      { label: 'Attempt Evaluation' },
    ],
  },
  {
    pattern: /^\/instructor\/classes\/[^/]+\/?$/,
    title: 'Class Details',
    breadcrumbs: [
      { label: 'Schedule & Classes', to: '/instructor/schedule' },
      { label: 'Class Details' },
    ],
  },
  {
    pattern: /^\/instructor\/attendance\/mark\/?$/,
    title: 'Mark Attendance',
    breadcrumbs: [
      { label: 'Attendance', to: '/instructor/attendance' },
      { label: 'Mark Attendance' },
    ],
  },
  {
    pattern: /^\/instructor\/attendance\/history\/?$/,
    title: 'Attendance History',
    breadcrumbs: [
      { label: 'Attendance', to: '/instructor/attendance' },
      { label: 'History' },
    ],
  },
  {
    pattern: /^\/instructor\/attendance\/learners\/[^/]+\/?$/,
    title: 'Learner Attendance',
    breadcrumbs: [
      { label: 'Attendance', to: '/instructor/attendance' },
      { label: 'History', to: '/instructor/attendance/history' },
      { label: 'Learner Summary' },
    ],
  },
  {
    pattern: /^\/instructor\/announcements\/[^/]+\/?$/,
    title: 'Announcement Details',
    breadcrumbs: [
      { label: 'Announcements', to: '/instructor/announcements' },
      { label: 'Announcement Details' },
    ],
  },
];

function resolvePageMeta(pathname) {
  for (const matcher of ROUTE_META_MATCHERS) {
    if (matcher.pattern.test(pathname)) {
      return { title: matcher.title, breadcrumbs: matcher.breadcrumbs };
    }
  }

  for (const section of INSTRUCTOR_NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.end ? pathname === item.to : pathname.startsWith(item.to)) {
        return {
          title: item.label,
          breadcrumbs:
            item.to === '/instructor'
              ? []
              : [{ label: section.label }, { label: item.label }],
        };
      }
    }
  }

  return { title: 'Instructor Workspace', breadcrumbs: [] };
}

export function InstructorLayout() {
  const { user, organization, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const mainRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [location.pathname, location.search]);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const { title, breadcrumbs } = resolvePageMeta(location.pathname);

  return (
    <div className="inst-shell">
      <InstructorSidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="inst-main" ref={mainRef}>
        <InstructorHeader
          title={title}
          breadcrumbs={breadcrumbs}
          user={user}
          organization={organization}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="inst-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
