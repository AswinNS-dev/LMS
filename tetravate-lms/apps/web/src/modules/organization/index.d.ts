import React from 'react';

export interface RouteDefinition {
  path: string;
  element: React.ReactNode;
  title: string;
}

export declare const organizationRoutes: RouteDefinition[];

export declare const ORGANIZATION_PATHS: {
  ROOT: string;
  DASHBOARD: string;
  USERS: string;
  INSTRUCTORS: string;
  LEARNERS: string;
  COURSES: string;
  BATCHES: string;
  ENROLLMENTS: string;
  REPORTS: string;
  ANNOUNCEMENTS: string;
  SETTINGS: string;
  PROFILE: string;
};

export interface OrganizationModuleProps {
  initialScreen?: string;
}

export declare const OrganizationModule: React.FC<OrganizationModuleProps>;

export default OrganizationModule;
