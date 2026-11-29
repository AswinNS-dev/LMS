/**
 * TETRAVATE LMS - Executive Dashboard Data Service
 * Real-world multi-timeframe analytics datasets for Organization Admin
 */

export const ENROLLMENT_TRENDS_BY_TIMEFRAME = {
  '7D': {
    label: 'Last 7 Days',
    summary: '+48 enrollments this week',
    total: 48,
    points: [
      { date: 'Nov 21', value: 5, growth: '+2 vs avg', label: 'Thursday' },
      { date: 'Nov 22', value: 8, growth: '+4 vs avg', label: 'Friday' },
      { date: 'Nov 23', value: 4, growth: '-1 vs avg', label: 'Saturday' },
      { date: 'Nov 24', value: 3, growth: '-2 vs avg', label: 'Sunday' },
      { date: 'Nov 25', value: 11, growth: '+6 vs avg', label: 'Monday' },
      { date: 'Nov 26', value: 9, growth: '+4 vs avg', label: 'Tuesday' },
      { date: 'Nov 27', value: 8, growth: '+3 vs avg', label: 'Wednesday (Today)' },
    ],
  },
  '30D': {
    label: 'Last 30 Days',
    summary: '+142 enrollments (12.4% MoM)',
    total: 142,
    points: [
      { date: 'Nov 01', value: 18, growth: '+4%', label: 'Nov 01 - 05' },
      { date: 'Nov 06', value: 24, growth: '+8%', label: 'Nov 06 - 10' },
      { date: 'Nov 12', value: 20, growth: '+3%', label: 'Nov 11 - 15' },
      { date: 'Nov 18', value: 29, growth: '+14%', label: 'Nov 16 - 20' },
      { date: 'Nov 23', value: 26, growth: '+9%', label: 'Nov 21 - 25' },
      { date: 'Nov 27', value: 25, growth: '+11%', label: 'Nov 26 - 30' },
    ],
  },
  '90D': {
    label: 'Last 90 Days',
    summary: '+384 total cohort enrollments',
    total: 384,
    points: [
      { date: 'Sep 01', value: 45, growth: '+12%', label: 'Early Sep' },
      { date: 'Sep 15', value: 58, growth: '+18%', label: 'Mid Sep' },
      { date: 'Oct 01', value: 62, growth: '+15%', label: 'Early Oct' },
      { date: 'Oct 15', value: 74, growth: '+22%', label: 'Mid Oct' },
      { date: 'Nov 01', value: 68, growth: '+16%', label: 'Early Nov' },
      { date: 'Nov 27', value: 77, growth: '+24%', label: 'Late Nov' },
    ],
  },
  '12M': {
    label: 'Last 12 Months',
    summary: '+1,240 enterprise learners admitted',
    total: 1240,
    points: [
      { date: 'Dec', value: 48, growth: '+10%', label: 'Dec 2025' },
      { date: 'Jan', value: 65, growth: '+18%', label: 'Jan 2026' },
      { date: 'Feb', value: 78, growth: '+12%', label: 'Feb 2026' },
      { date: 'Mar', value: 92, growth: '+20%', label: 'Mar 2026' },
      { date: 'Apr', value: 84, growth: '+8%', label: 'Apr 2026' },
      { date: 'May', value: 105, growth: '+24%', label: 'May 2026' },
      { date: 'Jun', value: 118, growth: '+16%', label: 'Jun 2026' },
      { date: 'Jul', value: 110, growth: '+11%', label: 'Jul 2026' },
      { date: 'Aug', value: 126, growth: '+19%', label: 'Aug 2026' },
      { date: 'Sep', value: 138, growth: '+21%', label: 'Sep 2026' },
      { date: 'Oct', value: 132, growth: '+14%', label: 'Oct 2026' },
      { date: 'Nov', value: 144, growth: '+22%', label: 'Nov 2026' },
    ],
  },
};

export const LEARNER_PROGRESSION_DATA = [
  {
    key: 'active',
    label: 'Active & Engaged',
    count: 255,
    percentage: 60,
    color: '#2563EB',
    subText: 'Regular module progression',
  },
  {
    key: 'completed',
    label: 'Graduated / Certified',
    count: 106,
    percentage: 25,
    color: '#16A34A',
    subText: 'Completed curriculum milestones',
  },
  {
    key: 'at_risk',
    label: 'At-Risk / Needs Attention',
    count: 64,
    percentage: 15,
    color: '#D97706',
    subText: '>10 days since last login',
  },
];

export const TOP_COURSES_BENCHMARK = [
  {
    id: 'c-101',
    code: 'CS-401',
    title: 'Multi-Tenant Systems & Data Isolation',
    instructor: 'System Architecture Team',
    enrolled: 135,
    completion: 80,
    category: 'Cloud & Systems',
  },
  {
    id: 'c-102',
    code: 'CS-402',
    title: 'Distributed Cloud & AI Systems',
    instructor: 'Dr. Vikram Sethi',
    enrolled: 164,
    completion: 86,
    category: 'Distributed Systems',
  },
  {
    id: 'c-103',
    code: 'SE-218',
    title: 'Zero-Trust Security Architecture',
    instructor: 'Rohan Kulkarni',
    enrolled: 128,
    completion: 79,
    category: 'Cybersecurity',
  },
  {
    id: 'c-104',
    code: 'CS-400',
    title: 'Full Stack Architecture & Microservices',
    instructor: 'Tetravate Engineering',
    enrolled: 120,
    completion: 75,
    category: 'Software Engineering',
  },
  {
    id: 'c-105',
    code: 'DE-305',
    title: 'Real-Time Streaming Pipelines',
    instructor: 'Ananya Deshmukh',
    enrolled: 112,
    completion: 68,
    category: 'Data Engineering',
  },
];

export const CATEGORY_DISTRIBUTION = [
  {
    id: 'cat-1',
    name: 'Software Engineering',
    percentage: 42,
    students: 520,
    color: '#2563EB',
    coursesCount: 11,
  },
  {
    id: 'cat-2',
    name: 'Cloud & DevOps',
    percentage: 28,
    students: 347,
    color: '#0284C7',
    coursesCount: 8,
  },
  {
    id: 'cat-3',
    name: 'Security & Compliance',
    percentage: 18,
    students: 223,
    color: '#D97706',
    coursesCount: 5,
  },
  {
    id: 'cat-4',
    name: 'Data & AI Systems',
    percentage: 12,
    students: 150,
    color: '#16A34A',
    coursesCount: 4,
  },
];

export const EXECUTIVE_PERFORMANCE_METRICS = {
  overallProgress: 78,
  engagementRate: 91.4,
  curriculumHealth: 94,
  cohortVelocity: '4.2 mod/wk',
  passRate: 88.6,
  slaResponseTime: '2.1 hrs',
  activeLearnersTotal: 425,
};
