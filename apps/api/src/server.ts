import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';
import authRouter from './routes/auth.js';
import catalogRouter from './routes/catalog.js';
import pricingRouter from './routes/pricing.js';
import designsRouter, { shareRouter } from './routes/designs.js';
import adminRouter from './routes/admin.js';
import salesRouter from './routes/sales.js';

if (!process.env.DATABASE_URL) {
  const fallback =
    process.env.POSTGRES_PRISMA_URL ??
    process.env.POSTGRES_URL ??
    process.env.STORAGE_DATABASE_URL ??
    process.env.STORAGE_URL;
  if (fallback) process.env.DATABASE_URL = fallback;
}

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };
export const prisma = globalForPrisma.__prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.__prisma = prisma;

const app = express();
app.set('trust proxy', 1);
app.set('json replacer', (_key: string, value: unknown) => (typeof value === 'bigint' ? value.toString() : value));
app.disable('x-powered-by');
app.use(helmet());

const allowedOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin: string) =>
  process.env.NODE_ENV !== 'production' &&
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/i.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin) ||
        isLocalDevOrigin(origin) ||
        (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(
  '/api/v1/auth/login',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use('/api/v1/auth/register', rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false }));
app.use('/api/v1', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.get('/api/v1/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', service: 'homestudio-api' });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(503).json({ status: 'degraded', database: 'unavailable', service: 'homestudio-api' });
  }
});
app.use('/api/v1/auth', authRouter);
app.use('/api/v1', catalogRouter);
app.use('/api/v1/pricing', pricingRouter);
app.use('/api/v1/designs', designsRouter);
app.use('/api/v1/share', shareRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/sales', salesRouter);
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err && typeof err === 'object' && 'issues' in err && Array.isArray(err.issues)) {
    const issues = (err as { issues: { path: (string | number)[]; message: string }[] }).issues;
    return res.status(400).json({ error: 'INVALID_INPUT', issues: issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  }
  const status = typeof err === 'object' && err && 'status' in err && typeof err.status === 'number' ? err.status : 500;
  const code = typeof err === 'object' && err && 'code' in err && typeof err.code === 'string' ? err.code : 'INTERNAL_ERROR';
  if (status >= 500) console.error(err);
  res.status(status).json({ error: code, message: status >= 500 ? 'Something went wrong. Please try again.' : (err as Error).message });
});

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT ?? 4000);
  app.listen(port, () => console.log(`HomeStudio API running at http://localhost:${port}`));
}

export default app;
