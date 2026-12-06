/**
 * TETRAVATE LMS - Organization Admin Constants
 */

export const USER_ROLES = {
  ORG_ADMIN: 'Organization Admin',
  INSTRUCTOR: 'Instructor',
  LEARNER: 'Learner',
};

export const COURSE_STATUS = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
};

export const BATCH_STATUS = {
  UPCOMING: 'Upcoming',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const ENROLLMENT_STATUS = {
  PENDING: 'Pending',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export const COURSE_CATEGORIES = [
  'Cloud & AI',
  'Cybersecurity',
  'Data Engineering',
  'Software Engineering',
  'Instructional Design',
  'Platform Ops',
  'DevOps & SRE'
];

export const DIFFICULTY_LEVELS = [
  'Beginner',
  'Intermediate',
  'Advanced'
];

export const COURSE_DURATIONS = [
  '2 Weeks',
  '4 Weeks',
  '6 Weeks',
  '8 Weeks',
  '12 Weeks',
  'Self-Paced'
];

export const VISIBILITY_OPTIONS = [
  'Org-Wide',
  'Invite Only',
  'Department Specific'
];

export const ANNOUNCEMENT_AUDIENCES = [
  'All Organization Users',
  'All Instructors',
  'All Learners',
  'CS-402 Enrolled Cohort',
  'Autumn Cohort 2026',
  'Security Operations Team'
];

export const ANNOUNCEMENT_TYPES = [
  'System Notice',
  'Deadline Reminder',
  'Maintenance Window',
  'Curriculum Update',
  'Urgent Alert'
];

export const ANNOUNCEMENT_PRIORITIES = [
  'Normal',
  'High',
  'Urgent'
];

export const DEPARTMENTS = [
  'Administration',
  'Cloud & AI',
  'Data Systems',
  'Cloud Engineering',
  'Security Ops',
  'Data Engineering',
  'Platform Ops',
  'Enterprise Architecture'
];
