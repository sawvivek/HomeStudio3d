# Local Setup (Windows PowerShell)

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop (for PostgreSQL)

## First run

```powershell
# From the repository root
Copy-Item .env.example .env
# Edit .env and set JWT_SECRET to a unique random value of at least 32 characters.
docker compose up -d
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

- Web: http://localhost:5173
- API health: http://localhost:4000/api/v1/health

## Local demo accounts

All seeded accounts use `Demo@12345` (local development only):

- Buyer: `buyer@homestudio.test`
- Sales: `sales@homestudio.test`
- Admin: `admin@homestudio.test`

Public registration always creates a Buyer. Sales and Admin roles are seeded for local development; do not expose those demo accounts in production.

## Checks

```powershell
npm run test
npm run typecheck
```

The development container used to prepare this starter could not complete `npm install` because the package registry connection timed out. Run the commands above on your machine with network access; do not treat the current code as build-verified until these checks pass.
