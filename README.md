# Virtual Science Lab SaaS — Foundation

Foundation setup for a multi-tenant Virtual Science Lab Simulation SaaS platform for secondary schools (Physics, Chemistry, and Biology).

## Project Structure

```text
├── backend/                 # Independent Node.js + Express.js + Mongoose API
│   └── src/
│       ├── config/          # Env validation & MongoDB connection
│       ├── controllers/     # HTTP request handlers
│       ├── middleware/      # Error handler, 404 handler, Zod request validation
│       ├── models/          # Mongoose schemas & models
│       ├── routes/          # Express API routes (/api/v1)
│       ├── services/        # Business logic & diagnostics
│       ├── utils/           # AppError, asyncHandler, API response helpers
│       └── validators/      # Zod validation schemas
├── frontend/                # Independent Next.js (App Router + TypeScript) client
│   ├── app/                 # Routes & layouts
│   ├── components/          # Reusable UI primitives, AppShell, health panel
│   ├── hooks/               # Custom React hooks
│   ├── services/            # Fetch API client & domain services
│   ├── types/               # TypeScript API & domain types
│   └── utils/               # Shared frontend utilities
└── docker-compose.yml       # Optional local MongoDB 7.0 container
```

## Setup & Running Locally

### 1. Start MongoDB
Use Docker Compose (or provide your MongoDB Atlas URI in `backend/.env`):
```bash
docker compose up -d
```

### 2. Configure Environment Variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Run Backend & Frontend Independently
In terminal 1 (Backend on `http://localhost:5000`):
```bash
npm run dev:backend
```

In terminal 2 (Frontend on `http://localhost:3000`):
```bash
npm run dev:frontend
```

## Quality Checks
- `npm run typecheck` — TypeScript check for both `backend` and `frontend`
- `npm run lint` — ESLint check for both `backend` and `frontend`
- `npm run build` — Production build for both `backend` and `frontend`
- `npm run test:backend` — Backend API & validation tests
