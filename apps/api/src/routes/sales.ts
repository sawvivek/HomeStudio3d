import { Router } from 'express';
import { prisma } from '../server.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth, requireRole('SALES_EXECUTIVE', 'ADMIN'));
router.get('/buyers', async (req: AuthRequest, res, next) => {
  try {
    const where = req.user!.role === 'ADMIN' ? {} : { assignedBySales: { some: { salesId: req.user!.id } } };
    const buyers = await prisma.user.findMany({ where: { ...where, role: 'BUYER' }, select: { id: true, name: true, email: true, createdAt: true, designs: { select: { id: true, name: true, status: true, totalUpgradePaise: true, basePriceSnapshotPaise: true, updatedAt: true }, orderBy: { updatedAt: 'desc' } } }, orderBy: { name: 'asc' } });
    res.json({ buyers });
  } catch (e) { next(e); }
});
router.get('/designs', async (req: AuthRequest, res, next) => {
  try {
    const assignments = req.user!.role === 'ADMIN' ? undefined : { user: { assignedBySales: { some: { salesId: req.user!.id } } } };
    const designs = await prisma.design.findMany({ where: assignments, select: { id: true, name: true, status: true, totalUpgradePaise: true, basePriceSnapshotPaise: true, createdAt: true, updatedAt: true, user: { select: { id: true, name: true, email: true } }, unit: { include: { project: true } }, selections: { include: { surface: true, finish: true } } }, orderBy: { updatedAt: 'desc' } });
    res.json({ designs });
  } catch (e) { next(e); }
});
export default router;
