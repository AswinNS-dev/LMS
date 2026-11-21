/**
 * Shared Type Definitions for TETRAVATE LMS
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: {
    code: string;
    details?: unknown;
  };
  timestamp: string;
}

export type HealthStatus = 'healthy' | 'degraded' | 'down';

export interface HealthCheckData {
  status: HealthStatus;
  uptime: number;
  environment: string;
  timestamp: string;
  services: {
    database: {
      status: 'connected' | 'disconnected' | 'mocked';
      provider: string;
    };
    api: {
      status: 'running';
      version: string;
      port: number;
    };
  };
}

export type UserRole = 
  | 'PLATFORM_ADMIN'
  | 'ORG_ADMIN'
  | 'INSTRUCTOR'
  | 'LEARNER';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Course {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  instructorId: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
}

export interface LmsModule {
  code: string;
  name: string;
  description: string;
  status: 'active' | 'in_development' | 'planned';
}
