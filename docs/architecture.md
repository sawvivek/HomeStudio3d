# HomeStudio 3D Architecture

## Runtime layers

1. **Web client** — React, Vite, TypeScript, React Router, Zustand, React Three Fiber and Drei. The browser owns camera movement, finish previews and immediate indicative price feedback.
2. **API** — Express and TypeScript. The API authenticates users, checks roles and resource ownership, serves project/catalogue data, validates finish selections, and recalculates every saved design price from database values.
3. **Data and assets** — PostgreSQL through Prisma. GLB models and PBR textures should be served from object storage/CDN in production; the current starter uses a procedural sample apartment until a licensed builder model is supplied.

## Request flow

- Open apartment: client requests published project/unit data, including room surfaces and compatible finishes.
- Change finish: Zustand updates the selected surface material and local indicative price without a network request.
- Save design: client sends only `unitId`, name, and surface/finish IDs. The API checks unit membership, compatibility and availability, recalculates paise, then stores the server-computed total and line snapshots.
- Share: API returns a 128-bit random token once and stores only its SHA-256 hash. Public share route returns a limited read-only projection without owner identity.
- Confirm: Sales must be assigned to the buyer; confirmation changes status to `CONFIRMED` and records an audit event.

## Trust boundaries

- Browser values, including prices, are untrusted.
- Role claims are verified from the signed access token and checked again on each protected route.
- Buyer design reads are scoped by owner ID.
- Sales reads and confirmations are scoped to seeded/managed buyer assignments.
- Public share responses use an explicit field selection and never include the owner's email.

## 3D model strategy

The repository currently contains a procedural geometry sample, not an architect-supplied GLB. Replace it with a GLB that follows `docs/model-contract.md`. Do not label the procedural sample as a production architectural model. First-person desktop movement is included in the sample viewer; mobile joystick, GLB loading, model upload validation and WebXR remain later tasks.
