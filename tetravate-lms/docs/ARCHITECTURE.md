# TETRAVATE LMS Architecture Documentation

## Overview
TETRAVATE LMS is an enterprise multi-tenant Learning Management System engineered using a monorepo workspace pattern.

## Monorepo Layout
```
tetravate-lms/
├── apps/
│   ├── web/         # React 18 + Vite frontend
│   └── api/         # Node.js + Express + TypeScript backend
├── packages/
│   ├── shared-types/# Universal TypeScript interfaces & enums
│   └── validation/  # Cross-tier validation schemas & helpers
├── docs/            # Specifications and system architecture
└── infrastructure/  # Docker & deployment configs
```

## Communication Protocol
- **Frontend -> Backend**:
  - Development proxy: Vite proxies `/api` calls directly to `http://localhost:5000`.
  - Production / direct: CORS-enabled endpoints on `http://localhost:5000/api/v1`.
- **Response Format**:
  All API endpoints return standard enveloped JSON:
  ```json
  {
    "success": true,
    "message": "Operation successful",
    "data": { ... },
    "error": null,
    "timestamp": "2026-11-21T14:30:00.000Z"
  }
  ```

## Multi-Tenant Isolation Strategy
- All tenant entities relate to an `Organization` ID.
- User authentication resolves tenant context and attaches the `organizationId` to requests.
- Queries are tenant-partitioned to guarantee zero data cross-leakage between client organizations.
