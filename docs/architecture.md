# HomeStudio 3D Architecture

## System overview

HomeStudio 3D is a browser-based, three-tier application. The React client handles presentation, interactive apartment previews, and indicative pricing. The Express API is the security and business-rule boundary. PostgreSQL, accessed through Prisma, is the source of truth for users, published inventory, finishes, saved designs, pricing snapshots, assignments, and audit events.

```mermaid
flowchart LR
    person["Buyer / Sales / Admin"]
    subgraph browser["Browser - apps/web"]
        spa["React 19 + Vite + TypeScript"]
        router["React Router pages"]
        state["Zustand studio state"]
        scene["React Three Fiber / Three.js scene"]
        http["Axios API client"]
        router --> spa
        state --> scene
        spa --> router
        spa --> http
    end

    subgraph api["API - apps/api"]
        express["Express server"]
        controls["Helmet / CORS / rate limits"]
        auth["JWT authentication and role checks"]
        validation["Zod request validation"]
        routes["Auth / catalogue / pricing / designs / sales / admin routes"]
        pricing["Authoritative pricing service"]
        prisma["Prisma ORM"]
        express --> controls --> routes
        routes --> auth
        routes --> validation
        routes --> pricing
        routes --> prisma
    end

    db[("PostgreSQL")]
    assets["Procedural sample scene<br/>Future: approved GLB and PBR assets"]

    person --> spa
    http <-->|"HTTPS in deployment; JSON API"| express
    prisma --> db
    assets -. "rendered by scene" .-> scene
```

## Runtime layers

### Web client

Located in `apps/web`, the client uses React, Vite, TypeScript, React Router, Zustand, TanStack React Query, Axios, React Three Fiber, Three.js, and Drei.

- Pages provide public project browsing, the Studio, authentication, buyer designs, Sales workspace, and Admin workspace.
- Zustand holds in-progress studio selections and camera/view state.
- The 3D scene previews surface choices immediately. Browser-calculated prices are for feedback only and are not trusted by the API.
- The Axios client calls the versioned API under `/api/v1` and attaches the access token for protected requests.
- The current scene uses procedural geometry. Loading an architect-supplied GLB and validating its material slots are future work.

### API

Located in `apps/api`, the Express server exposes REST endpoints under `/api/v1`.

- `auth.ts`: Buyer registration, login, logout, and current-user lookup.
- `catalog.ts`: published projects/units, active finishes, and surface compatibility.
- `pricing.ts`: server-side indicative quote endpoint.
- `designs.ts`: save/list/read designs, sharing, and confirmation.
- `sales.ts`: Sales and Admin buyer/design views.
- `admin.ts`: catalogue, user-role, assignment, dashboard, analytics, and audit operations.
- `middleware/auth.ts`: access-token authentication and role enforcement.
- `services/pricing.ts`: shared integer-paise pricing calculation.
- `server.ts`: middleware setup, database health check, API routing, and error responses.

Express applies Helmet, CORS, JSON request-size limits, and rate limits. Protected route modules authenticate requests and enforce role and ownership/assignment boundaries. Zod schemas validate supported request data. The server recalculates saved-design prices using database values rather than accepting client prices.

### Data and assets

PostgreSQL is the source of truth and Prisma is defined by `apps/api/prisma/schema.prisma`. The core entities are:

- `User` and role (`BUYER`, `SALES_EXECUTIVE`, `ADMIN`)
- `Project`, `Unit`, `Room`, and `Surface`
- `Finish` and the `SurfaceFinish` compatibility join
- `Design` and `DesignSelection`
- `SalesAssignment` and `AuditLog`

All monetary amounts are stored as integer paise (`BigInt`). Design records preserve the base-price snapshot, authoritative total upgrade amount, and per-selection price snapshots.

No builder GLB or production texture pack is currently supplied. Production model and PBR assets should be approved and served from managed object storage/CDN. See [model-contract.md](model-contract.md) for node names, size targets, units, and asset licensing requirements.

## Request and data flows

### Browse and preview

1. The client requests published projects and units from `GET /api/v1/projects`.
2. The client fetches the selected unit and its rooms, surfaces, defaults, and compatible finishes from `GET /api/v1/units/:id`.
3. Finish choices update the local studio state and scene without requiring a save request.
4. The client may request `POST /api/v1/pricing/quote` for a server-side indicative quote.

### Save a design

1. The authenticated buyer submits the unit ID, design name, and selected surface/finish IDs.
2. The API verifies that the unit is published, each surface belongs to that unit, each finish is compatible and active, and no surface is duplicated.
3. The pricing service computes upgrades from database rates and surface areas.
4. The API persists the design, base-price snapshot, selection rows, and authoritative upgrade amount.
5. The client receives the saved design and server-computed total.

The client must not submit or control authoritative prices. A lower-priced selection does not generate a credit; taxes are excluded.

### Share a design

1. An authenticated owner requests a share link for their design.
2. The API generates a random 128-bit token, returns it once, and stores only its SHA-256 hash.
3. A public request to `GET /api/v1/share/:token` hashes the presented token and looks up the matching design.
4. The public response is an explicit read-only projection that omits owner identity and token hashes. The owner can revoke the link.

### Sales confirmation

1. Sales users can list only buyers assigned to them; Admin users can access the broader Sales workspace.
2. A Sales confirmation is allowed only when the design owner has an assignment to that Sales user.
3. On success, the design status becomes `CONFIRMED` and an audit event is recorded.

## Trust boundaries and controls

| Boundary | Rule |
|---|---|
| Browser to API | Treat all browser input, including finish IDs and prices, as untrusted; validate and recalculate on the server. |
| Authentication | Verify the signed JWT on protected routes. Public registration assigns the Buyer role server-side. |
| Buyer data | Scope private design reads and writes to the authenticated owner. |
| Sales data | Restrict Sales access and confirmation to buyers linked by `SalesAssignment`. |
| Admin operations | Require the Admin role for user, catalogue, assignment, analytics, and audit endpoints. |
| Public sharing | Use opaque bearer tokens, store hashes only, and return a limited read-only response. |
| Request handling | Apply input validation, API/login/registration rate limits, Helmet headers, CORS rules, and JSON body size limits. |

## Local and deployed topology

### Local development

- `npm run dev` starts the API and web workspaces concurrently.
- Vite serves the web application on port `5173`.
- Express serves the API on port `4000`.
- `docker compose up -d` starts PostgreSQL 16 on port `5432`.
- Prisma migrations and seed data are managed with the root `db:*` npm scripts.

### Vercel configuration

`vercel.json` configures separate Vercel Services:

- `apps/web` builds and serves the Vite single-page application with an SPA fallback.
- `apps/api` builds the Express/Prisma API.
- `/api/*` requests are routed to the API service; other routes go to the web service.
- Production requires a hosted PostgreSQL connection, a unique JWT secret, and an appropriate `WEB_ORIGIN`.

Operational readiness such as production asset storage/CDN, backups, monitoring, and disaster recovery still requires setup.

## Known architecture gaps

- The 3D runtime does not yet load and validate builder GLB assets.
- Mobile joystick/touch navigation and WebXR are not implemented.
- Offline save retry/autosave recovery is not implemented.
- Comprehensive API integration, authorization, security, and browser E2E tests remain outstanding.
- Access-token refresh/rotation and password reset are not implemented.
