import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../server.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
const router = Router();
const credentials = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(10).max(128),
});

const ROLE_LABEL: Record<'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN', string> = {
  BUYER: 'Buyer',
  SALES_EXECUTIVE: 'Seller',
  ADMIN: 'Admin',
};

function issueToken(user: { id: string; role: string }) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  return jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '15m' });
}

router.post('/register', async (req, res, next) => {
  try {
    // Public registration is Buyer-only; elevated roles are provisioned by an administrator.
    const data = credentials
      .extend({
        name: z.string().trim().min(2).max(80),
        role: z.enum(['BUYER', 'SALES_EXECUTIVE']).default('BUYER'),
      })
      .parse(req.body);
    // Sales roles are provisioned by an administrator, never by public signup.
    if (data.role !== 'BUYER') {
      return res.status(403).json({
        error: 'ROLE_REQUIRES_ADMIN',
        message: 'Seller accounts must be created or approved by an administrator.',
      });
    }
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) return res.status(409).json({ error: 'EMAIL_EXISTS', message: 'An account with this email already exists.' });
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 12), role: 'BUYER' },
    });
    res.status(201).json({ token: issueToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = credentials
      .extend({
        role: z.enum(['BUYER', 'SALES_EXECUTIVE', 'ADMIN']).optional(),
      })
      .parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' });
    }
    if (data.role && user.role !== data.role) {
      return res.status(403).json({
        error: 'ROLE_MISMATCH',
        message: `This email is registered as ${ROLE_LABEL[user.role]}. Choose ${ROLE_LABEL[user.role]} to sign in.`,
      });
    }
    res.json({ token: issueToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});
router.post('/logout', (_req, res) => res.status(204).end()); // JWT is stateless; client removes its access token.
router.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, name: true, email: true, role: true } });
    if (!user) return res.status(401).json({ error: 'UNAUTHENTICATED' });
    res.json({ user });
  } catch (e) { next(e); }
});
export default router;
