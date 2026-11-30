import type { VercelRequest, VercelResponse } from '@vercel/node';

type ExpressHandler = (req: VercelRequest, res: VercelResponse) => unknown;

let cachedApp: ExpressHandler | null = null;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!cachedApp) {
    const mod = await import('../apps/api/dist/src/server.js');
    cachedApp = mod.default as unknown as ExpressHandler;
  }
  return cachedApp(req, res);
}
