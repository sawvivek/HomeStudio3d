import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../server.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

const finishInput = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(['FLOOR', 'WALL', 'CABINET', 'COUNTERTOP', 'BACKSPLASH']),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  textureUrl: z.string().url().optional(),
  pricePaise: z.number().int().nonnegative(),
  pricingType: z.enum(['PER_SQFT', 'FIXED']),
  active: z.boolean().optional(),
});

const projectInput = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  description: z.string().trim().min(4).max(500),
  location: z.string().trim().min(2).max(120),
  published: z.boolean().optional(),
});

const unitPatchInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  configuration: z.enum(['1 BHK', '2 BHK', '3 BHK']).optional(),
  areaSqFt: z.number().positive().max(20000).optional(),
  basePricePaise: z.number().int().nonnegative().optional(),
  published: z.boolean().optional(),
});

async function linkCategorySurfaces(finishId: string, category: string) {
  const surfaces = await prisma.surface.findMany({ where: { category }, select: { id: true } });
  if (surfaces.length) {
    await prisma.surfaceFinish.createMany({
      data: surfaces.map((surface) => ({ surfaceId: surface.id, finishId })),
      skipDuplicates: true,
    });
  }
}

async function attachActors<T extends { actorId: string | null }>(logs: T[]) {
  const actorIds = [...new Set(logs.map((l) => l.actorId).filter((id): id is string => Boolean(id)))];
  if (!actorIds.length) return logs.map((l) => ({ ...l, actor: null }));
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true, email: true, role: true },
  });
  const actorMap = new Map(actors.map((a) => [a.id, a]));
  return logs.map((l) => ({ ...l, actor: l.actorId ? actorMap.get(l.actorId) ?? null : null }));
}

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [projects, units, buyers, designs, confirmed, recentRaw] = await Promise.all([
      prisma.project.count(),
      prisma.unit.count(),
      prisma.user.count({ where: { role: 'BUYER' } }),
      prisma.design.count(),
      prisma.design.count({ where: { status: 'CONFIRMED' } }),
      prisma.auditLog.findMany({ take: 10, orderBy: { createdAt: 'desc' } }),
    ]);
    const recent = await attachActors(recentRaw);
    res.json({ metrics: { projects, units, buyers, designs, confirmed }, recent });
  } catch (e) {
    next(e);
  }
});

router.get('/finishes', async (_req, res, next) => {
  try {
    const finishes = await prisma.finish.findMany({
      include: { _count: { select: { selections: true } } },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    res.json({ finishes });
  } catch (e) {
    next(e);
  }
});

router.post('/finishes', async (req: AuthRequest, res, next) => {
  try {
    const data = finishInput.parse(req.body);
    const finish = await prisma.finish.create({ data: { ...data, pricePaise: BigInt(data.pricePaise) } });
    await linkCategorySurfaces(finish.id, data.category);
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'FINISH_CREATED', entity: 'Finish', entityId: finish.id, metadata: { name: finish.name } },
    });
    res.status(201).json({ finish: { ...finish, _count: { selections: 0 } } });
  } catch (e) {
    next(e);
  }
});

router.patch('/finishes/:id', async (req: AuthRequest, res, next) => {
  try {
    const data = finishInput.partial().parse(req.body);
    const before = await prisma.finish.findUnique({ where: { id: req.params.id } });
    if (!before) return res.status(404).json({ error: 'NOT_FOUND' });
    const finish = await prisma.finish.update({
      where: { id: before.id },
      data: { ...data, ...(data.pricePaise !== undefined ? { pricePaise: BigInt(data.pricePaise) } : {}) },
      include: { _count: { select: { selections: true } } },
    });
    if (data.category && data.category !== before.category) {
      await linkCategorySurfaces(finish.id, data.category);
    }
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'FINISH_UPDATED',
        entity: 'Finish',
        entityId: finish.id,
        metadata: { before: { name: before.name, active: before.active }, after: { name: finish.name, active: finish.active } },
      },
    });
    res.json({ finish });
  } catch (e) {
    next(e);
  }
});

router.delete('/finishes/:id', async (req: AuthRequest, res, next) => {
  try {
    const finish = await prisma.finish.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { selections: true, defaultFor: true } } },
    });
    if (!finish) return res.status(404).json({ error: 'NOT_FOUND' });
    if (finish._count.defaultFor > 0) {
      return res.status(409).json({
        error: 'FINISH_IS_DEFAULT',
        message: 'This finish is assigned as a room default and cannot be removed.',
      });
    }
    if (finish._count.selections > 0) {
      return res.status(409).json({
        error: 'FINISH_IN_USE',
        message: 'This finish is part of saved designs. Disable it instead.',
      });
    }
    await prisma.finish.update({ where: { id: finish.id }, data: { active: false } });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'FINISH_DISABLED', entity: 'Finish', entityId: finish.id },
    });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { designs: true, salesAssignments: true, assignedBySales: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
  } catch (e) {
    next(e);
  }
});

router.patch('/users/:id/role', async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ role: z.enum(['BUYER', 'SALES_EXECUTIVE', 'ADMIN']) }).parse(req.body);
    if (req.params.id === req.user!.id && body.role !== 'ADMIN') {
      return res.status(409).json({ error: 'CANNOT_DEMOTE_SELF', message: 'You cannot remove your own Admin role.' });
    }
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role: body.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { designs: true, salesAssignments: true, assignedBySales: true } },
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'USER_ROLE_CHANGED',
        entity: 'User',
        entityId: user.id,
        metadata: { from: existing.role, to: body.role, email: user.email },
      },
    });
    res.json({ user });
  } catch (e) {
    next(e);
  }
});

router.get('/sales-assignments', async (_req, res, next) => {
  try {
    const assignments = await prisma.salesAssignment.findMany({
      include: {
        sales: { select: { id: true, name: true, email: true } },
        buyer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ assignments });
  } catch (e) {
    next(e);
  }
});

router.post('/sales-assignments', async (req: AuthRequest, res, next) => {
  try {
    const body = z.object({ salesId: z.string().uuid(), buyerId: z.string().uuid() }).parse(req.body);
    const [sales, buyer] = await Promise.all([
      prisma.user.findUnique({ where: { id: body.salesId } }),
      prisma.user.findUnique({ where: { id: body.buyerId } }),
    ]);
    if (sales?.role !== 'SALES_EXECUTIVE' || buyer?.role !== 'BUYER') {
      return res.status(422).json({
        error: 'INVALID_ASSIGNMENT_ROLES',
        message: 'Choose one Seller account and one Buyer account.',
      });
    }
    const assignment = await prisma.salesAssignment.upsert({
      where: { salesId_buyerId: body },
      update: {},
      create: body,
      include: {
        sales: { select: { id: true, name: true, email: true } },
        buyer: { select: { id: true, name: true, email: true } },
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'SALES_BUYER_ASSIGNED',
        entity: 'SalesAssignment',
        entityId: assignment.id,
        metadata: { salesEmail: sales.email, buyerEmail: buyer.email },
      },
    });
    res.status(201).json({ assignment });
  } catch (e) {
    next(e);
  }
});

router.delete('/sales-assignments/:id', async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.salesAssignment.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    await prisma.salesAssignment.delete({ where: { id: existing.id } });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'SALES_BUYER_UNASSIGNED', entity: 'SalesAssignment', entityId: existing.id },
    });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

router.get('/projects', async (_req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        units: {
          orderBy: { name: 'asc' },
          include: { _count: { select: { designs: true } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ projects });
  } catch (e) {
    next(e);
  }
});

router.post('/projects', async (req: AuthRequest, res, next) => {
  try {
    const data = projectInput.parse(req.body);
    const exists = await prisma.project.findUnique({ where: { slug: data.slug } });
    if (exists) return res.status(409).json({ error: 'SLUG_EXISTS', message: 'A project with this slug already exists.' });
    const project = await prisma.project.create({
      data: { ...data, published: data.published ?? false },
      include: { units: { include: { _count: { select: { designs: true } } } } },
    });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'PROJECT_CREATED', entity: 'Project', entityId: project.id, metadata: { name: project.name } },
    });
    res.status(201).json({ project });
  } catch (e) {
    next(e);
  }
});

router.patch('/projects/:id', async (req: AuthRequest, res, next) => {
  try {
    const data = projectInput.omit({ slug: true }).partial().parse(req.body);
    const existing = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    const project = await prisma.project.update({
      where: { id: existing.id },
      data,
      include: {
        units: {
          orderBy: { name: 'asc' },
          include: { _count: { select: { designs: true } } },
        },
      },
    });
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'PROJECT_UPDATED', entity: 'Project', entityId: project.id, metadata: { name: project.name, published: project.published } },
    });
    res.json({ project });
  } catch (e) {
    next(e);
  }
});

router.patch('/units/:id', async (req: AuthRequest, res, next) => {
  try {
    const data = unitPatchInput.parse(req.body);
    const existing = await prisma.unit.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    const unit = await prisma.unit.update({
      where: { id: existing.id },
      data: {
        ...data,
        ...(data.basePricePaise !== undefined ? { basePricePaise: BigInt(data.basePricePaise) } : {}),
      },
      include: { _count: { select: { designs: true } } },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'UNIT_UPDATED',
        entity: 'Unit',
        entityId: unit.id,
        metadata: { name: unit.name, published: unit.published, basePricePaise: unit.basePricePaise.toString() },
      },
    });
    res.json({ unit });
  } catch (e) {
    next(e);
  }
});

router.get('/analytics', async (_req, res, next) => {
  try {
    const [designs, selections] = await Promise.all([
      prisma.design.findMany({ select: { totalUpgradePaise: true, status: true } }),
      prisma.designSelection.groupBy({
        by: ['finishId'],
        _count: { finishId: true },
        orderBy: { _count: { finishId: 'desc' } },
        take: 10,
      }),
    ]);
    const ids = selections.map((s) => s.finishId);
    const finishes = await prisma.finish.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, category: true, colorHex: true },
    });
    const mostSelected = selections.map((s) => ({
      ...finishes.find((f) => f.id === s.finishId),
      finishId: s.finishId,
      count: s._count.finishId,
    }));
    const total = designs.reduce((sum, d) => sum + d.totalUpgradePaise, 0n);
    const confirmedCount = designs.filter((d) => d.status === 'CONFIRMED').length;
    res.json({
      designs: designs.length,
      confirmedCount,
      averageUpgradePaise: designs.length ? (total / BigInt(designs.length)).toString() : '0',
      mostSelected,
    });
  } catch (e) {
    next(e);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const rawLogs = await prisma.auditLog.findMany({ take: 100, orderBy: { createdAt: 'desc' } });
    const logs = await attachActors(rawLogs);
    res.json({ logs });
  } catch (e) {
    next(e);
  }
});

export default router;
