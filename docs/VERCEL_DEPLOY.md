# Deploying HomeStudio 3D to Vercel

This project is configured for single-project full-stack deployment on **Vercel** (`apps/web` Vite SPA + `api/index.ts` Express/Prisma serverless API).

## Files Added for Vercel
- `vercel.json` — configures build (`npm run vercel-build`), static output (`apps/web/dist`), Prisma/API bundle files, `/api/*` routing, and SPA fallback routing.
- `api/index.ts` — Vercel serverless entrypoint that loads the compiled Express app (`apps/api/dist/src/server.js`).
- `.vercelignore` — excludes local `.env` and `node_modules` from uploads.

## Required Environment Variables in Vercel
Set these in **Vercel Project Settings → Environment Variables** (or via `vercel env add`):
- `DATABASE_URL` — PostgreSQL connection string (e.g., Neon, Supabase, or Vercel Postgres with SSL).
- `JWT_SECRET` — random string of at least 32 characters.
- `WEB_ORIGIN` — your deployed Vercel origin (e.g., `https://your-project.vercel.app`) or `*`.

## Database Migration & Seed (One-Time Against Cloud Postgres)
Before or right after deploying, run migrations and seed your cloud PostgreSQL database from `homestudio3d`:

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npm run db:seed
```

## Deploy via Vercel CLI
From the `homestudio3d` directory:

```powershell
npx vercel login
npx vercel
# For production:
npx vercel --prod
```
