export interface ModuleDefinition {
  code: string;
  name: string;
  category: string;
  description: string;
  status: 'Ready' | 'In Progress' | 'Planned';
}

export const LMS_MODULES: ModuleDefinition[] = [
  { code: 'M01', name: 'Platform Administration', category: 'Core', description: 'Overall platform administration and configuration', status: 'Ready' },
  { code: 'M02', name: 'Tenant Management', category: 'Multi-Tenant', description: 'Organization onboarding and tenant isolation', status: 'Ready' },
  { code: 'M03', name: 'Auth & Authorization', category: 'Security', description: 'RBAC (Platform Admin, Org Admin, Instructor, Learner)', status: 'Ready' },
  { code: 'M04', name: 'User Management', category: 'Core', description: 'User accounts, invitations, and profiles', status: 'In Progress' },
  { code: 'M05', name: 'Course Management', category: 'Academic', description: 'Course creation, syllabus, and catalog', status: 'Ready' },
  { code: 'M06', name: 'Content Management', category: 'Academic', description: 'Modules, lessons, and multimedia assets', status: 'Planned' },
  { code: 'M07', name: 'Enrollment Management', category: 'Operations', description: 'Course assignment, self-enrollment, workflows', status: 'In Progress' },
  { code: 'M08', name: 'Learning Progress', category: 'Analytics', description: 'Learner activity, completion tracking, milestones', status: 'Planned' },
  { code: 'M09', name: 'Assessment Management', category: 'Academic', description: 'Quizzes, exams, and question banks', status: 'Planned' },
  { code: 'M10', name: 'Evaluation & Grading', category: 'Academic', description: 'Scoring, rubrics, and feedback delivery', status: 'Planned' },
  { code: 'M11', name: 'AI Management', category: 'Future Scope', description: 'AI service connectors and controls', status: 'Planned' },
  { code: 'M12', name: 'Personalized Assistant', category: 'Future Scope', description: 'AI-assisted tutoring and adaptive paths', status: 'Planned' },
  { code: 'M13', name: 'Analytics & Reporting', category: 'Analytics', description: 'Executive dashboards and compliance metrics', status: 'Planned' },
  { code: 'M14', name: 'Notification Management', category: 'Communications', description: 'Email, push, and event-driven alerts', status: 'Planned' },
  { code: 'M15', name: 'Subscription & Billing', category: 'Operations', description: 'Multi-tenant plans and billing cycles', status: 'Planned' },
];
