/**
 * TETRAVATE LMS - Sidebar Navigation Groups & Screen Metadata
 */

export const NAV_GROUPS = [
  {
    group: 'MAIN',
    label: 'Main',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: 'LayoutDashboard',
        path: '/organization/dashboard',
        badge: null,
      },
    ],
  },
  {
    group: 'ORGANIZATION MANAGEMENT',
    label: 'Organization Management',
    items: [
      {
        id: 'users',
        label: 'Users',
        icon: 'Users',
        path: '/organization/users',
        badgeKey: 'usersCount',
        badgeType: 'primary',
      },
      {
        id: 'instructors',
        label: 'Instructors',
        icon: 'GraduationCap',
        path: '/organization/instructors',
        badgeKey: 'instructorsCount',
        badgeType: 'info',
      },
      {
        id: 'learners',
        label: 'Learners',
        icon: 'UserCheck',
        path: '/organization/learners',
        badgeKey: 'learnersCount',
        badgeType: 'primary',
      },
      {
        id: 'courses',
        label: 'Courses',
        icon: 'BookOpen',
        path: '/organization/courses',
        badgeKey: 'coursesCount',
        badgeType: 'neutral',
      },
      {
        id: 'batches',
        label: 'Batches',
        icon: 'Layers',
        path: '/organization/batches',
        badgeKey: 'batchesCount',
        badgeType: 'neutral',
      },
      {
        id: 'enrollments',
        label: 'Enrollments',
        icon: 'UserPlus',
        path: '/organization/enrollments',
        badgeKey: 'pendingEnrollmentsCount',
        badgeType: 'warning',
      },
    ],
  },
  {
    group: 'INSIGHTS',
    label: 'Insights',
    items: [
      {
        id: 'reports',
        label: 'Reports & Analytics',
        icon: 'BarChart3',
        path: '/organization/reports',
        badge: null,
      },
    ],
  },
  {
    group: 'ACADEMIC OPERATIONS',
    label: 'Academic Operations',
    items: [
      {
        id: 'academic-calendar',
        label: 'Academic Calendar',
        icon: 'CalendarDays',
        path: '/organization/academic-calendar',
        badge: null,
      },
      {
        id: 'certificates',
        label: 'Certificate Management',
        icon: 'Award',
        path: '/organization/certificates',
        badge: null,
      },
    ],
  },
  {
    group: 'SYSTEM',
    label: 'System',
    items: [
      {
        id: 'announcements',
        label: 'Announcements',
        icon: 'Bell',
        path: '/organization/announcements',
        badgeKey: 'announcementsCount',
        badgeType: 'neutral',
      },
      {
        id: 'settings',
        label: 'Organization Settings',
        icon: 'Settings',
        path: '/organization/settings',
        badge: null,
      },
      {
        id: 'profile',
        label: 'Profile Settings',
        icon: 'User',
        path: '/organization/profile',
        badge: null,
      },
    ],
  },
];

export const SCREEN_METADATA = {
  dashboard: { group: 'MAIN', label: 'Dashboard Overview', title: 'Organization Dashboard', desc: 'Real-time overview of learners, instructors, courses, and pending operations.' },
  users: { group: 'ORGANIZATION MANAGEMENT', label: 'User Management', title: 'User Directory', desc: 'Manage organization users, role permissions, and access states.' },
  instructors: { group: 'ORGANIZATION MANAGEMENT', label: 'Instructors', title: 'Instructor Directory', desc: 'Manage faculty roster, teaching workloads, and course allocations.' },
  learners: { group: 'ORGANIZATION MANAGEMENT', label: 'Learners', title: 'Learner Management', desc: 'Track enrolled learners, academic progress, and certificate achievements.' },
  courses: { group: 'ORGANIZATION MANAGEMENT', label: 'Courses', title: 'Course Catalog & Management', desc: 'Curate, author, publish, and assign organization curriculum.' },
  batches: { group: 'ORGANIZATION MANAGEMENT', label: 'Batches', title: 'Batch & Cohort Management', desc: 'Schedule training cohorts, allocate instructors, and monitor cohort timelines.' },
  enrollments: { group: 'ORGANIZATION MANAGEMENT', label: 'Enrollments', title: 'Enrollment Management', desc: 'Review enrollment requests, assign learners, and track completion status.' },
  reports: { group: 'INSIGHTS', label: 'Reports & Analytics', title: 'Reports & Learning Analytics', desc: 'Comprehensive analytics on completions, learner engagement, and faculty performance.' },
  'academic-calendar': { group: 'ACADEMIC OPERATIONS', label: 'Academic Calendar', title: 'Academic Calendar', desc: 'Plan, organize and monitor academic activities and important schedules.' },
  certificates: { group: 'ACADEMIC OPERATIONS', label: 'Certificate Management', title: 'Certificate Management', desc: 'Manage certificate templates, learner achievements and certificate records.' },
  announcements: { group: 'SYSTEM', label: 'Announcements', title: 'Announcements & Communication', desc: 'Broadcast targeted notifications and announcements across cohorts and faculty.' },
  settings: { group: 'SYSTEM', label: 'Organization Settings', title: 'Organization Settings & Branding', desc: 'Configure tenant profile, white-label branding, academic rules, and security policies.' },
  profile: { group: 'SYSTEM', label: 'Profile Settings', title: 'Admin Profile Settings', desc: 'Manage administrator account credentials, personal contact, and security preferences.' },
};
