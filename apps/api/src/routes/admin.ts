import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../server.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
const router = Router();
router.use(requireAuth, requireRole('ADMIN'));
const finishInput = z.object({ name: z.string().trim().min(2).max(80), category: z.string().min(2), colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), textureUrl: z.string().url().optional(), pricePaise: z.number().int().nonnegative(), pricingType: z.enum(['PER_SQFT','FIXED']), active: z.boolean().optional() });
router.get('/dashboard', async (_req, res, next) => { try {
  const [projects, units, buyers, designs, confirmed, recent] = await Promise.all([
    prisma.project.count(), prisma.unit.count(), prisma.user.count({ where: { role: 'BUYER' } }), prisma.design.count(), prisma.design.count({ where: { status: 'CONFIRMED' } }),
    prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: 'desc' } })
  ]);
  res.json({ metrics: { projects, units, buyers, designs, confirmed }, recent });
} catch (e) { next(e); } });
router.get('/finishes', async (_req, res, next) => { try { res.json({ finishes: await prisma.finish.findMany({ orderBy: [{ category: 'asc' }, { name: 'asc' }] }) }); } catch (e) { next(e); } });
router.post('/finishes', async (req: AuthRequest, res, next) => { try {
  const data = finishInput.parse(req.body); const finish = await prisma.finish.create({ data: { ...data, pricePaise: BigInt(data.pricePaise) } });
  const surfaces = await prisma.surface.findMany({ where: { category: data.category }, select: { id: true } });
  if (surfaces.length) await prisma.surfaceFinish.createMany({ data: surfaces.map(surface => ({ surfaceId: surface.id, finishId: finish.id })), skipDuplicates: true });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'FINISH_CREATED', entity: 'Finish', entityId: finish.id, metadata: { name: finish.name } } });
  res.status(201).json({ finish });
} catch (e) { next(e); } });
router.patch('/finishes/:id', async (req: AuthRequest, res, next) => { try {
  const data = finishInput.partial().parse(req.body); const before = await prisma.finish.findUnique({ where: { id: req.params.id } });
  if (!before) return res.status(404).json({ error: 'NOT_FOUND' });
  const finish = await prisma.finish.update({ where: { id: before.id }, data: { ...data, ...(data.pricePaise !== undefined ? { pricePaise: BigInt(data.pricePaise) } : {}) } });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'FINISH_UPDATED', entity: 'Finish', entityId: finish.id, metadata: { before: { name: before.name, active: before.active }, after: { name: finish.name, active: finish.active } } } });
  res.json({ finish });
} catch (e) { next(e); } });
router.delete('/finishes/:id', async (req: AuthRequest, res, next) => { try {
  const finish = await prisma.finish.findUnique({ where: { id: req.params.id }, include: { _count: { select: { selections: true } } } });
  if (!finish) return res.status(404).json({ error: 'NOT_FOUND' });
  if (finish._count.selections > 0) return res.status(409).json({ error: 'FINISH_IN_USE', message: 'This finish is part of saved designs. Disable it instead.' });
  await prisma.finish.update({ where: { id: finish.id }, data: { active: false } });
  await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'FINISH_DISABLED', entity: 'Finish', entityId: finish.id } });
  res.status(204).end();
} catch (e) { next(e); } });
router.get('/users', async (_req, res, next) => { try { const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, createdAt: true }, orderBy: { createdAt: 'desc' } }); res.json({ users }); } catch (e) { next(e); } });
router.patch('/users/:id/role', async (req: AuthRequest, res, next) => { try { const body = z.object({ role: z.enum(['BUYER','SALES_EXECUTIVE','ADMIN']) }).parse(req.body); if (req.params.id === req.user!.id && body.role !== 'ADMIN') return res.status(409).json({ error: 'CANNOT_DEMOTE_SELF' }); const user = await prisma.user.update({ where: { id: req.params.id }, data: { role: body.role }, select: { id: true, name: true, email: true, role: true } }); await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'USER_ROLE_CHANGED', entity: 'User', entityId: user.id, metadata: { role: body.role } } }); res.json({ user }); } catch (e) { next(e); } });
router.post('/sales-assignments', async (req: AuthRequest, res, next) => { try { const body = z.object({ salesId: z.string().uuid(), buyerId: z.string().uuid() }).parse(req.body); const [sales, buyer] = await Promise.all([prisma.user.findUnique({ where: { id: body.salesId } }), prisma.user.findUnique({ where: { id: body.buyerId } })]); if (sales?.role !== 'SALES_EXECUTIVE' || buyer?.role !== 'BUYER') return res.status(422).json({ error: 'INVALID_ASSIGNMENT_ROLES' }); const assignment = await prisma.salesAssignment.upsert({ where: { salesId_buyerId: body }, update: {}, create: body }); await prisma.auditLog.create({ data: { actorId: req.user!.id, action: 'SALES_BUYER_ASSIGNED', entity: 'SalesAssignment', entityId: assignment.id } }); res.status(201).json({ assignment }); } catch (e) { next(e); } });
router.get('/analytics', async (_req, res, next) => { try { const [designs, selections] = await Promise.all([prisma.design.findMany({ select: { totalUpgradePaise: true } }), prisma.designSelection.groupBy({ by: ['finishId'], _count: { finishId: true }, orderBy: { _count: { finishId: 'desc' } }, take: 10 })]); const ids = selections.map(s => s.finishId); const finishes = await prisma.finish.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, category: true } }); const mostSelected = selections.map(s => ({ ...finishes.find(f => f.id === s.finishId), count: s._count.finishId })); const total = designs.reduce((sum, d) => sum + d.totalUpgradePaise, 0n); res.json({ designs: designs.length, averageUpgradePaise: designs.length ? (total / BigInt(designs.length)).toString() : '0', mostSelected }); } catch (e) { next(e); } });
router.get('/audit-logs', async (_req, res, next) => { try { const logs = await prisma.auditLog.findMany({ take: 100, orderBy: { createdAt: 'desc' } }); res.json({ logs }); } catch (e) { next(e); } });
export default router;
