# Database Architecture

PostgreSQL is the source of truth. Prisma schema is in `apps/api/prisma/schema.prisma`.

| Model | Purpose |
|---|---|
| User | Account identity, password hash and server-assigned role |
| Project | Published residential project |
| Unit | Apartment configuration, area and base price in paise |
| Room | Room grouping within a unit |
| Surface | Named customization slot, area, category and default finish |
| Finish | Catalogue item, PBR colour/texture reference, price and availability |
| SurfaceFinish | Many-to-many compatibility between surfaces and finishes |
| Design | Buyer-owned saved design and authoritative total upgrade price |
| DesignSelection | Finish choice and immutable per-selection price snapshot |
| SalesAssignment | Sales-to-buyer assignment boundary |
| AuditLog | Administrative and confirmation activity |

## Money rules

All monetary values are integer paise (`BigInt`). Per-square-foot catalogue rates are stored as paise per square foot. The browser may calculate an indicative preview, but the API recalculates the amount before saving. Downgrades are clamped to zero. Taxes are excluded.

## Local migration and seed

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

The seed is intended for local/demo data. Never run destructive seed logic against production data.
