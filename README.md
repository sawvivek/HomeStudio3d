# HomeStudio 3D

HomeStudio 3D is a full-stack MVP for an interactive apartment customization experience aimed at off-plan homebuyers. Buyers can explore a published unit, preview finishes in a 3D scene, calculate an indicative upgrade price, save a design, and share it through a read-only link. Sales executives can work with assigned buyers, and administrators can manage users, catalogue items, assignments, analytics, and audit activity.

> **Current status:** Stage 1 is an implementation foundation, not a production-ready home-customization platform. The repository includes a procedural apartment scene and local seeded demo data; it does not include a licensed builder GLB, PBR asset pack, or completed production operations. See [Development progress](DEVELOPMENT_PROGRESS.md) for the exact completed and outstanding work.

## Project goals

- Let a buyer visualize finish choices on an apartment model.
- Separate browser preview values from server-authoritative prices.
- Store immutable, database-backed design selections and price snapshots.
- Restrict designs and approvals to the correct buyer, sales executive, or administrator.
- Provide a public, read-only view for designs that the owner chooses to share.
- Define a model and data contract that can later be replaced with builder-provided assets.

## Repository structure

```text
homestudio3d/
├── apps/
│   ├── api/                    Express API and Prisma
│   │   ├── prisma/
│   │   │   ├── schema.prisma   PostgreSQL data model
│   │   │   └── seed.ts         Demo users, project, units and finishes
│   │   └── src/
│   │       ├── routes/         REST route modules
│   │       ├── middleware/     Authentication and authorization
│   │       └── services/       Pricing and pricing tests
│   └── web/                    React/Vite customer and staff UI
│       ├── public/models/      GLB placement area
│       ├── public/textures/    Texture placement area
│       └── src/
│           ├── components/     3D scene and shared UI
│           ├── lib/            API and colour helpers
│           ├── pages/          Application routes
│           └── store/          Zustand studio state
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── model-contract.md
│   ├── openapi.yaml
│   ├── setup.md
│   └── VERCEL_DEPLOY.md
├── docker-compose.yml
├── vercel.json
└── package.json
```

## Technology stack

| Area | Technology |
|---|---|
| Web application | React 19, Vite 6, TypeScript 5.7, React Router 7 |
| 3D experience | Three.js, React Three Fiber, Drei |
| Client state and data | Zustand, TanStack React Query, Axios |
| API | Node.js 20+, Express 4, TypeScript |
| Validation and security | Zod, JWT, bcryptjs, Helmet, CORS, express-rate-limit |
| Database | PostgreSQL 16, Prisma ORM 6 |
| Testing | Node test runner with `tsx --test` |
| Deployment | Vercel Services with a Vite web service and Express API service |

## Implemented features

### Public experience

- Landing page and project/unit browsing.
- Published project data for Greenwood Residences.
- 1 BHK, 2 BHK, and 3 BHK apartment variants.
- Buyer registration and login.
- Public read-only design sharing through an opaque token.

### 3D apartment studio

- Procedural apartment geometry for the Living Room, Kitchen, Bedrooms, and Bathroom.
- Room-specific floor and wall colour slots.
- Kitchen cabinet, countertop, and backsplash slots.
- Dollhouse/orbit camera with room targeting.
- Desktop WASD movement with raycast and wall collision blocking.
- Live finish selection and indicative upgrade pricing.
- Database catalogue loading and compatibility filtering.

The scene is explicitly a procedural demonstration. It is not a builder-supplied architectural model and must not be treated as the final unit geometry.

### Buyer workspace

- Role-aware dashboard.
- Saved-design list and design detail view.
- Profile page and sign-out navigation.
- Design save and share/revoke operations.
- Base price, upgrade price, and selected finish snapshots.

### Sales workspace

- View buyers assigned to the signed-in sales executive.
- View designs belonging to assigned buyers.
- Confirm/lock designs only for assigned buyers.
- Administrators can view all sales designs.

### Admin workspace

- Platform metrics for projects, units, buyers, designs, and confirmed designs.
- User list and role updates.
- Finish catalogue creation, editing, enable/disable, and disable-when-unused behavior.
- Sales-to-buyer assignment creation.
- Analytics for average upgrade value and most-selected finishes.
- Recent audit-log records.

## Application routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing page |
| `/projects` | Public | Browse published projects and units |
| `/studio` | Public | Interactive apartment customization |
| `/login` | Public | Register or log in |
| `/dashboard` | Authenticated | Buyer dashboard |
| `/profile` | Authenticated | Account profile |
| `/designs` | Authenticated | Buyer saved-design list |
| `/designs/:id` | Authenticated owner | Saved-design detail |
| `/shared/:token` | Public | Read-only shared design |
| `/sales` | Sales or Admin | Assigned buyers and design queue |
| `/admin` | Admin | Administration workspace |

The browser also checks authentication locally, while every protected API route performs server-side authentication and role checks.

## Local setup on Windows

### Requirements

- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop
- Windows PowerShell

### 1. Configure environment variables

From the repository root:

```powershell
Copy-Item .env.example .env
```

Set `JWT_SECRET` in `.env` to a unique random string of at least 32 characters. The default `.env.example` uses the following local database URL:

```dotenv
DATABASE_URL="postgresql://homestudio:homestudio_dev@localhost:5432/homestudio?schema=public"
JWT_SECRET="replace-this-with-a-random-secret-at-least-32-characters-long"
PORT=4000
WEB_ORIGIN="http://localhost:5173"
VITE_API_URL="http://localhost:4000/api/v1"
```

To generate a suitable secret with PowerShell:

```powershell
-join ((1..64) | ForEach-Object { '{0:X}' -f (Get-Random -Maximum 16) })
```

### 2. Start PostgreSQL

```powershell
docker compose up -d
docker compose ps
```

The local database is exposed on port `5432` and stored in the `homestudio_pgdata` Docker volume.

### 3. Install dependencies

```powershell
npm install
```

The root `postinstall` script generates the Prisma Client.

### 4. Prepare and seed the database

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

`db:migrate` creates the initial local migration. `db:seed` resets or creates demo records only as seed/upsert data and should not be used as a destructive production migration strategy.

### 5. Start development servers

```powershell
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:4000/api/v1
- Health: http://localhost:4000/api/v1/health

## Local demo accounts

Open http://localhost:5173/login and use one of the local seed accounts below. All three accounts use the same password:

**Password:** `Demo@12345`

| Role | Email | Password |
|---|---|---|
| Buyer | `buyer@homestudio.test` | `Demo@12345` |
| Sales Executive | `sales@homestudio.test` | `Demo@12345` |
| Administrator | `admin@homestudio.test` | `Demo@12345` |

These credentials are for local development only. Public registration always assigns the `BUYER` role. Never expose the seeded Sales or Admin accounts in a public demo or production deployment.

The demo Sales account is assigned to the demo Buyer account.

## Seeded data

The seed creates:

- Greenwood Residences, published in Mumbai, Maharashtra.
- Three units: A-1002 (1 BHK), A-1204 (2 BHK), and A-1801 (3 BHK).
- Room and surface slots for floors and walls.
- Separate kitchen cabinets, countertop, and backsplash slots.
- Active finishes across FLOOR, WALL, CABINET, COUNTERTOP, and BACKSPLASH categories.
- Default finishes and surface-to-finish compatibility mappings.

## API summary

The complete machine-readable API definition is in [docs/openapi.yaml](docs/openapi.yaml).

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | API and PostgreSQL health |
| `POST` | `/api/v1/auth/register` | Create a Buyer account |
| `POST` | `/api/v1/auth/login` | Create an access token |
| `POST` | `/api/v1/auth/logout` | Client-side stateless logout |
| `GET` | `/api/v1/auth/me` | Get the current authenticated user |
| `GET` | `/api/v1/projects` | List published projects and units |
| `GET` | `/api/v1/units/:id` | Get rooms, surfaces, and compatible finishes |
| `GET` | `/api/v1/finishes` | List active finishes |
| `GET` | `/api/v1/surfaces/:id/finishes` | List compatible finishes for a surface |
| `POST` | `/api/v1/pricing/quote` | Return an indicative server-side quote |
| `POST` | `/api/v1/designs` | Save a server-priced design |
| `GET` | `/api/v1/designs` | List the buyer's designs |
| `GET` | `/api/v1/designs/:id` | Get an owned design |
| `POST` | `/api/v1/designs/:id/share` | Create or rotate a share token |
| `DELETE` | `/api/v1/designs/:id/share` | Revoke sharing |
| `GET` | `/api/v1/share/:token` | Public read-only design projection |
| `POST` | `/api/v1/designs/:id/confirm` | Confirm a design as Sales or Admin |
| `GET/POST/PATCH/DELETE` | `/api/v1/admin/finishes` | Manage finish catalogue items |
| `GET` | `/api/v1/admin/users` | List users |
| `PATCH` | `/api/v1/admin/users/:id/role` | Change a user role |
| `POST` | `/api/v1/admin/sales-assignments` | Assign a Sales account to a Buyer |
| `GET` | `/api/v1/admin/dashboard` | Platform metrics |
| `GET` | `/api/v1/admin/analytics` | Upgrade and finish analytics |
| `GET` | `/api/v1/admin/audit-logs` | Recent audit events |
| `GET` | `/api/v1/sales/buyers` | List assigned buyers |
| `GET` | `/api/v1/sales/designs` | List the assigned Sales/Admin design queue |

Protected routes use a Bearer JWT. Public registration cannot request an elevated role.

## Security and authorization

- Passwords are hashed with bcrypt.
- JWT access tokens authenticate protected requests.
- Public registration always creates `BUYER`.
- Buyer design reads are restricted to design ownership.
- Sales design reads and confirmations require a `SalesAssignment`.
- Administrator routes require the `ADMIN` role.
- Admins cannot demote themselves.
- Login is limited to 10 attempts per 15 minutes.
- Registration is limited to 5 attempts per hour.
- General API traffic is limited to 300 requests per 15 minutes.
- API responses use Helmet, CORS configuration, JSON size limits, and Zod input validation.
- Share links contain 128 random bits; only a SHA-256 token hash is persisted.
- Public share responses use an explicit projection and omit owner identity and token hashes.
- Finish changes, role changes, assignments, and confirmations create audit events where implemented.

## Pricing rules

All money is stored as integer paise; one rupee is 100 paise. BigInt values prevent currency floating-point drift.

- `PER_SQFT`: `(selected rate - default rate) × surface area`, rounded to the nearest paise.
- `FIXED`: difference between the selected fixed price and the default fixed price.
- A cheaper finish or finish with no price increase produces no credit or downgrade.
- Browser totals are indicative only.
- Design save requests send unit, name, and selected surface/finish IDs.
- The API validates the unit, surface ownership, finish compatibility, and active availability.
- The API recalculates totals and stores the authoritative upgrade total and per-selection snapshots.

The Node test in [pricing.test.ts](apps/api/src/services/pricing.test.ts) verifies PRD test case TC-05: ₹1,25,640.

## Database model

[schema.prisma](apps/api/prisma/schema.prisma) defines:

- `User`, `Role`, and password/role data.
- `Project` and published residential units.
- `Room` and customizable `Surface` slots.
- `Finish` and fixed/per-square-foot pricing.
- `SurfaceFinish` compatibility mappings.
- `Design` and buyer ownership.
- `DesignSelection` with finish and price snapshots.
- `SalesAssignment`.
- `AuditLog`.

See [Database architecture](docs/database.md) for details and money-handling rules.

## 3D model contract

Production models should follow [docs/model-contract.md](docs/model-contract.md):

- GLB/glTF 2.0 format.
- One unit equals one metre.
- Origin near the apartment entrance.
- Target under 30 MB compressed and below 250,000 triangles.
- PBR materials and 1K textures where practical.
- Customizable nodes named with matching database `slotKey` values.
- Collision meshes prefixed with `collider_`.
- Model, texture, licence, attribution, and commercial-use metadata recorded.

The current application is not yet a GLB loader; it uses procedural geometry, and no material-slot upload validator is implemented.

## Available npm scripts

Run these from the repository root:

| Command | Purpose |
|---|---|
| `npm run dev` | Run API and web in watch mode concurrently |
| `npm run build` | Build API and web workspaces |
| `npm run typecheck` | Run API and web TypeScript builds |
| `npm run test` | Run the API pricing test suite |
| `npm run db:generate` | Generate the Prisma Client |
| `npm run db:migrate` | Create/apply a development migration |
| `npm run db:seed` | Seed demo users, catalogue, project, units, and assignments |
| `npm run db:studio` | Open Prisma Studio |

Stop local PostgreSQL:

```powershell
docker compose down
```

This keeps the Docker volume and seeded data. To remove the volume too:

```powershell
docker compose down -v
```

Use volume removal only when local database data can be discarded.

## Testing

Run the existing pricing tests:

```powershell
npm run test
```

Run builds/type checking:

```powershell
npm run typecheck
```

The repository has not yet completed full API integration, authorization, security, browser E2E, 3D performance, or mobile testing.

## Vercel deployment

The project uses Vercel Services:

- `apps/web` serves the Vite SPA.
- `apps/api` serves the Express API.
- `/api/*` is routed to the API service.
- SPA navigation falls back to `/index.html`.

Set these environment variables in Vercel for Production and Preview:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Hosted PostgreSQL connection string |
| `JWT_SECRET` | Unique random secret with at least 32 characters |
| `WEB_ORIGIN` | Deployed frontend origin, or `*` only if intentionally unrestricted |
| `NODE_ENV` | `production` |

For the production database:

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npm run db:seed
npx vercel --prod
```

Do not run the demo seed against a real production database unless the demo data is acceptable. Full deployment instructions are in [Vercel deployment notes](docs/VERCEL_DEPLOY.md).

## Known limitations

- No licensed builder-provided GLB or real apartment model is included.
- External GLB/PBR asset loading and model-slot validation are not implemented.
- Mobile virtual joystick, touch look, and mobile collision controls are incomplete.
- WebXR VR/AR is not implemented.
- Studio save is not available offline and does not yet include retry/autosave recovery.
- Design editing, full design compare, PDF/CSV exports, and extensive audit UI remain incomplete.
- Project/unit CRUD, password reset, refresh-token rotation, email delivery, and backups are not implemented.
- There are no comprehensive API, authorization, security, E2E, or cross-device 3D test suites.
- Production storage/CDN, HTTPS operations, monitoring, and disaster recovery require additional setup.

## Before a real customer demo

1. Install dependencies and confirm the web/API builds pass.
2. Generate Prisma Client and apply migrations against PostgreSQL.
3. Run the seed and verify all demo routes.
4. Replace the procedural apartment with an approved builder GLB.
5. Validate every GLB material node against the database surface `slotKey`.
6. Replace demo data and demo credentials.
7. Test pricing, authentication, ownership, Sales assignment, sharing, and confirmation flows.
8. Verify desktop and mobile behavior on target devices.
9. Configure HTTPS, hosted PostgreSQL, backups, CDN/storage, monitoring, and secret rotation.

Do not describe the procedural scene as a supplied builder model or claim an untested performance target.
