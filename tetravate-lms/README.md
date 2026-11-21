# TETRAVATE LMS

A scalable, multi-tenant Learning Management System built with React, Node.js, Express, TypeScript, and Prisma.

## Project Structure

```text
tetravate-lms/
│
├── apps/
│   │
│   ├── web/                     # React 18 + Vite frontend
│   │   ├── public/              # Static assets
│   │   ├── src/
│   │   │   ├── assets/          # Icons, images
│   │   │   ├── components/      # Reusable UI components
│   │   │   ├── layouts/         # Page layout wrappers
│   │   │   ├── pages/           # Route views & pages
│   │   │   ├── modules/         # Module-specific frontend views
│   │   │   ├── routes/          # Navigation and routing
│   │   │   ├── services/        # API client and network requests
│   │   │   ├── hooks/           # Custom React hooks
│   │   │   └── types/           # Frontend TypeScript types
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── api/                     # Node.js + Express backend
│       ├── src/
│       │   ├── config/          # Environment configuration
│       │   ├── modules/         # Modular controllers & routers (M01-M15)
│       │   ├── middleware/      # Auth, CORS, logging, error handling
│       │   ├── database/        # Prisma client & database connection
│       │   ├── utils/           # Standard response envelopes & logger
│       │   └── server.ts        # Express app entrypoint
│       ├── prisma/              # Prisma schema & migrations
│       ├── package.json
│       ├── tsconfig.json
│       └── .env
│
├── packages/
│   ├── shared-types/            # Shared DTOs and interfaces
│   └── validation/              # Shared data validation schemas
│
├── docs/                        # Architecture & API documentation
├── infrastructure/              # Docker Compose & deployment configs
├── .gitignore
├── package.json
└── README.md
```

## Quick Start

### 1. Install Dependencies
Run the installation from the root `tetravate-lms` directory:

```bash
cd tetravate-lms
npm install
```

### 2. Start Both Frontend & Backend in Development Mode
To start both apps concurrently:

```bash
npm run dev
```

This starts:
- **Backend API**: `http://localhost:5000`
- **Frontend Web**: `http://localhost:5173`

### 3. Individual App Commands
You can also run each app individually:

```bash
# Start backend only
npm run dev:api

# Start frontend only
npm run dev:web
```

## API Endpoints
- **Root Status**: `GET http://localhost:5000/`
- **Health Check**: `GET http://localhost:5000/api/v1/health`
- **Course Management (M05)**: `GET http://localhost:5000/api/v1/courses`
