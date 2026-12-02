# Deploying HomeStudio 3D to Vercel (Services)

This project is configured as a single multi-service Vercel project using **Vercel Services** (`apps/web` Vite SPA + `apps/api` Express/Prisma backend).

## Configuration
- `vercel.json` defines two services:
  - `web` (`apps/web`) — serves `/` with SPA fallback to `/index.html`
  - `api` (`apps/api`, entrypoint `src/server.ts`) — serves `/api/*`

## Required Environment Variables in Vercel
Set these in **Vercel Project Settings → Environment Variables** (Production & Preview):
- `DATABASE_URL` — hosted PostgreSQL URL (e.g., Neon, Supabase, or Vercel Storage Postgres)
- `JWT_SECRET` — random string of at least 32 characters
- `WEB_ORIGIN` — `*` (or your deployed Vercel origin)
- `NODE_ENV` — `production`

In production, the web app always calls the API on the same origin at `/api/v1`; a stale `VITE_API_URL` value cannot redirect requests to localhost.

## Database Migration & Seed (One-Time Against Cloud Postgres)
```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
npm run db:seed
```

## Deploy via GitHub or Vercel CLI
- Import `sawvivek/HomeStudio3d` in Vercel (keep Root Directory `./` and select **Services** when prompted), or run:
```powershell
npx vercel login
npx vercel link
npx vercel --prod
```
