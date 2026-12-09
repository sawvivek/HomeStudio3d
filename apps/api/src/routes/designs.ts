import { Router } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { prisma } from '../server.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { computeUnitSelections } from '../services/designPricing.js';

const router = Router();
const selectionSchema = z.object({ surfaceId: z.string().uuid(), finishId: z.string().min(1) });
const designSchema = z.object({
  unitId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  selections: z.array(selectionSchema).min(1).max(50),
});
const designPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    selections: z.array(selectionSchema).min(1).max(50).optional(),
  })
  .refine((data) => data.name !== undefined || data.selections !== undefined, {
    message: 'Provide a design name or finish selections to update.',
  });

router.use(requireAuth);

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const body = designSchema.parse(req.body);
    const unit = await prisma.unit.findFirst({ where: { id: body.unitId, published: true } });
    if (!unit) return res.status(404).json({ error: 'UNIT_NOT_FOUND' });

    const priced = await computeUnitSelections(prisma, body.unitId, body.selections);
    const design = await prisma.design.create({
      data: {
        userId: req.user!.id,
        unitId: body.unitId,
        name: body.name,
        totalUpgradePaise: priced.total,
        basePriceSnapshotPaise: unit.basePricePaise,
        selections: { create: priced.rows },
      },
      select: {
        id: true,
        name: true,
        status: true,
        totalUpgradePaise: true,
        basePriceSnapshotPaise: true,
        createdAt: true,
        updatedAt: true,
        selections: { include: { surface: true, finish: true } },
        unit: { include: { project: true } },
      },
    });
    res.status(201).json({ design, authoritativeTotalUpgradePaise: priced.total.toString() });
  } catch (e) {
    next(e);
  }
});

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const designs = await prisma.design.findMany({
      where: { userId: req.user!.id },
      select: {
        id: true,
        name: true,
        status: true,
        totalUpgradePaise: true,
        basePriceSnapshotPaise: true,
        createdAt: true,
        updatedAt: true,
        unit: {
          select: {
            id: true,
            name: true,
            configuration: true,
            areaSqFt: true,
            project: { select: { name: true, location: true } },
          },
        },
        selections: { include: { surface: true, finish: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ designs });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const where =
      req.user!.role === 'ADMIN'
        ? { id: req.params.id }
        : req.user!.role === 'SALES_EXECUTIVE'
          ? {
              id: req.params.id,
              OR: [{ userId: req.user!.id }, { user: { assignedBySales: { some: { salesId: req.user!.id } } } }],
            }
          : { id: req.params.id, userId: req.user!.id };

    const design = await prisma.design.findFirst({
      where,
      select: {
        id: true,
        name: true,
        status: true,
        totalUpgradePaise: true,
        basePriceSnapshotPaise: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { id: true, name: true, email: true } },
        selections: { include: { surface: true, finish: true } },
        unit: { include: { project: true } },
      },
    });
    if (!design) return res.status(404).json({ error: 'NOT_FOUND' });
    res.json({ design });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', async (req: AuthRequest, res, next) => {
  try {
    const body = designPatchSchema.parse(req.body);
    const existing = await prisma.design.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: { unit: true },
    });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    if (existing.status === 'CONFIRMED') {
      return res.status(409).json({
        error: 'DESIGN_ALREADY_CONFIRMED',
        message: 'Confirmed designs are locked. Save a copy as a new design instead.',
      });
    }

    const priced = body.selections
      ? await computeUnitSelections(prisma, existing.unitId, body.selections)
      : null;

    const design = await prisma.$transaction(async (tx) => {
      if (priced) {
        await tx.designSelection.deleteMany({ where: { designId: existing.id } });
      }
      return tx.design.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(priced
            ? {
                totalUpgradePaise: priced.total,
                basePriceSnapshotPaise: existing.unit.basePricePaise,
                selections: { create: priced.rows },
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          status: true,
          totalUpgradePaise: true,
          basePriceSnapshotPaise: true,
          createdAt: true,
          updatedAt: true,
          selections: { include: { surface: true, finish: true } },
          unit: { include: { project: true } },
        },
      });
    });

    res.json({ design, authoritativeTotalUpgradePaise: design.totalUpgradePaise.toString() });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.design.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND' });
    if (existing.status === 'CONFIRMED') {
      return res.status(409).json({
        error: 'DESIGN_ALREADY_CONFIRMED',
        message: 'Confirmed designs cannot be deleted.',
      });
    }
    await prisma.design.delete({ where: { id: existing.id } });
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

router.post('/:id/share', async (req: AuthRequest, res, next) => {
  try {
    const design = await prisma.design.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!design) return res.status(404).json({ error: 'NOT_FOUND' });
    const token = crypto.randomBytes(16).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await prisma.design.update({ where: { id: design.id }, data: { shareTokenHash: hash } });
    res.json({ shareToken: token });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id/share', async (req: AuthRequest, res, next) => {
  try {
    const design = await prisma.design.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!design) return res.status(404).json({ error: 'NOT_FOUND' });
    await prisma.design.update({ where: { id: design.id }, data: { shareTokenHash: null } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/confirm', requireRole('SALES_EXECUTIVE', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const design = await prisma.design.findUnique({ where: { id: req.params.id }, include: { user: true } });
    if (!design) return res.status(404).json({ error: 'NOT_FOUND' });
    if (req.user!.role === 'SALES_EXECUTIVE') {
      const assignment = await prisma.salesAssignment.findUnique({
        where: { salesId_buyerId: { salesId: req.user!.id, buyerId: design.userId } },
      });
      if (!assignment) return res.status(403).json({ error: 'BUYER_NOT_ASSIGNED' });
    }
    await prisma.design.update({ where: { id: design.id }, data: { status: 'CONFIRMED' } });
    const updated = {
      id: design.id,
      name: design.name,
      status: 'CONFIRMED' as const,
      totalUpgradePaise: design.totalUpgradePaise.toString(),
    };
    await prisma.auditLog.create({
      data: { actorId: req.user!.id, action: 'DESIGN_CONFIRMED', entity: 'Design', entityId: design.id },
    });
    res.json({ design: updated });
  } catch (e) {
    next(e);
  }
});

export default router;

// Public read-only route is mounted separately so it does not inherit requireAuth.
export const shareRouter = Router();
shareRouter.get('/:token', async (req, res, next) => {
  try {
    const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const design = await prisma.design.findFirst({
      where: { shareTokenHash: hash },
      select: {
        id: true,
        name: true,
        status: true,
        totalUpgradePaise: true,
        basePriceSnapshotPaise: true,
        createdAt: true,
        unit: { select: { name: true, configuration: true, areaSqFt: true, project: { select: { name: true, location: true } } } },
        selections: {
          select: {
            surface: { select: { name: true, slotKey: true, category: true } },
            finish: { select: { name: true, category: true, colorHex: true } },
            priceSnapshotPaise: true,
          },
        },
      },
    });
    if (!design) return res.status(404).json({ error: 'SHARE_NOT_FOUND' });
    res.json({ design });
  } catch (e) {
    next(e);
  }
});
