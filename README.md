# HomeStudio 3D — Full-stack MVP foundation

HomeStudio 3D is a browser-based apartment customization platform for off-plan homebuyers. This repository contains a React/TypeScript web client, Express/TypeScript API, PostgreSQL/Prisma data model, sample catalogue and a procedural interactive apartment scene.

> **Honest status:** This is an actively developed MVP foundation, not yet the complete production product described by the PRD. The repository has not completed a full dependency install/build in the preparation environment because npm registry requests timed out. The pricing acceptance calculation has been executed directly against the TypeScript pricing service and passed. See `DEVELOPMENT_PROGRESS.md` for exact implementation and remaining work.

## Stack

- Web: React 19, Vite, TypeScript, React Router, Zustand, React Three Fiber, Three.js, Drei, Axios
- API: Node.js, Express, TypeScript, Zod, JWT, bcryptjs, Helmet, express-rate-limit
- Data: PostgreSQL 16, Prisma ORM
- Tests: Node test assertions via `tsx --test` for pricing; broader API/browser suites are pending

## Local setup (Windows PowerShell)

1. Install Node.js 20+ and Docker Desktop.
2. Extract the project and open its root folder in VS Code.
3. Copy the environment file and replace the JWT secret with a random value of at least 32 characters:

```powershell
Copy-Item .env.example .env
```

4. Start PostgreSQL and install packages:

```powershell
docker compose up -d
npm install
```

5. Generate Prisma Client, create the local migration and seed sample data:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

6. Start both apps:

```powershell
npm run dev
```

- Web app: http://localhost:5173
- API health: http://localhost:4000/api/v1/health
- OpenAPI reference: `docs/openapi.yaml`

## Local demo accounts

All seeded accounts use `Demo@12345` (local development only):

- Buyer: `buyer@homestudio.test`
- Sales: `sales@homestudio.test`
- Admin: `admin@homestudio.test`

Public registration can create Buyer accounts only. Sales and Admin accounts are seeded for local evaluation; never use these credentials in production.

## Implemented in this build

- Monorepo structure for the web and API workspaces
- Public landing page and project listing
- Buyer registration and login; backend role values are server-assigned
- Role-based Buyer, Sales and Admin dashboards, with a profile page and sign-out navigation
- Development-only quick sign-in buttons for the seeded Buyer, Sales and Admin demo accounts
- Buyer saved-design list and detail views
- Admin dashboard metrics and finish catalogue add/enable/disable UI (edit API is available; inline edit UI is pending)
- Sales dashboard for assigned buyers and design confirmation
- Procedural 3D apartment with per-room floor colour slots, wall colour slots and separate kitchen cabinet/countertop/backsplash slots
- Desktop first-person WASD movement with wall raycast blocking, plus dollhouse orbit/room targeting
- Database-driven finish catalogue and client-side indicative pricing
- Server-side authoritative price recalculation on design save
- 128-bit read-only share tokens; only a SHA-256 token hash is stored
- Buyer ownership checks, Sales assignment checks, Admin role checks, rate limiting and audit events for finish/confirmation actions
- PRD worked-example pricing test and architecture/database/model/setup documentation

## Known limitations before a real demo

- No builder-provided GLB is included. The current scene is a labelled procedural sample and is not a production architectural model.
- Mobile virtual joystick and collision-aware touch movement are not implemented.
- The scene does not yet load external GLB files or PBR texture assets; admin GLB upload and material-slot validation remain outstanding.
- WebXR VR/AR is not implemented.
- The studio save flow requires the local API and PostgreSQL to be running; offline retry/autosave is not yet implemented.
- Full compare, PDF/CSV exports, full audit-log UI, user/role management UI, project/unit CRUD, password reset, refresh-token rotation, and comprehensive API/E2E/security tests remain outstanding.
- Production deployment, storage/CDN, email delivery, backups and HTTPS configuration are not included.

Do not represent the current procedural sample as a supplied builder model or claim untested performance targets. Refer to the PRD acceptance criteria before calling a feature complete.
