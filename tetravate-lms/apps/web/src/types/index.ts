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

export interface HealthCheckData {
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  environment: string;
  timestamp: string;
  services: {
    database: {
      status: string;
      provider: string;
    };
    api: {
      status: string;
      version: string;
      port: number;
    };
  };
  system?: {
    nodeVersion: string;
    platform: string;
    arch: string;
  };
}

export interface Course {
  id: string;
  title: string;
  description: string;
  instructor: string;
  category: string;
  duration: string;
  level: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}
