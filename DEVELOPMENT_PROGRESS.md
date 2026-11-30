# Development progress

Updated: 30 November 2026

## Stage 1 — Repository and architecture inspection
- [x] Located and inspected `homestudio3d-starter.zip` from the Library.
- [x] Read the HomeStudio 3D PRD, including requirements, pricing, model contract, schema, API and test plan.
- [x] Confirmed the starter does not include a builder GLB or licensed texture pack.
- [x] Confirmed local Node/npm runtime versions in the preparation environment.

## Stage 2 — Foundation and API hardening
- [x] Retained the React/Vite/TypeScript and Express/TypeScript monorepo.
- [x] Added SalesAssignment to the Prisma model.
- [x] Added the default-finish relation to Surface/Finish.
- [x] Added an initial PostgreSQL migration SQL file and migration lock file.
- [x] Added seed catalogue for flooring, paint, cabinets, countertop and backsplash; seed sample Sales-to-Buyer assignment.
- [x] Added login/register rate limits, 10-character password minimum, server-only Buyer registration role and short-lived access JWT.
- [x] Added BigInt JSON serialization and database-aware health endpoint.
- [x] Added Admin finish catalogue endpoints, user-role and sales-assignment management APIs, analytics and audit endpoints.
- [x] Added finish catalogue create/enable/disable UI with edit endpoint available in the API.
- [x] Added Sales buyer/design list and assignment-checked design confirmation.
- [x] Added server-side pricing validation and authoritative price recomputation when saving a design.
- [x] Added 128-bit share tokens stored as SHA-256 hashes and a limited public read-only share endpoint.
- [x] Added base-price and per-selection price snapshots to saved designs; share responses do not expose owner identity or token hashes.

## Stage 3 — Web experience
- [x] Added buyer registration/login and role-based post-login navigation.
- [x] Added Buyer dashboard, My Designs and Design Details pages.
- [x] Added Admin and Sales workspaces.
- [x] Added database-driven Studio catalogue, surface selection state, live indicative pricing and save/share flow.
- [x] Added per-room surface slot names in the procedural sample and kitchen cabinet/countertop/backsplash slots.
- [x] Added desktop first-person WASD movement with wall raycast blocking and dollhouse orbit camera/room targeting.
- [ ] Add proper mobile joystick and touch look controls.
- [ ] Load a supplied GLB and validate every named material slot.
- [ ] Complete design persistence restore/reopen and network retry/autosave UX.

## Stage 4 — Quality assurance and delivery
- [x] Added PRD TC-05 pricing unit test source.
- [x] Executed the actual pricing service directly with Node's TypeScript type stripping: **TC-05 PASS — ₹1,25,640**.
- [x] Added architecture, database, model-contract, setup and OpenAPI documentation.
- [ ] Install all npm dependencies and run full API/web builds.
- [ ] Validate Prisma schema, generate Prisma Client, run migration and seed against PostgreSQL.
- [ ] Run API integration, authorization, security and browser E2E tests.
- [ ] Verify 3D behaviour and performance on a reference laptop and Android phone.
- [ ] Implement remaining P0 acceptance tests and P1 scope.
- [ ] Prepare deployment configuration and production smoke tests.

## Verification note

`npm install` was attempted twice in the preparation environment but timed out while accessing the package registry. Consequently, `tsc` checks cannot resolve project dependencies and are not considered a successful build. The standalone pricing acceptance check passed. Complete the install/build/database steps locally before using this as a demonstration release.
