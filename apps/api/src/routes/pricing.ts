import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../server.js';
import { computeUnitSelections } from '../services/designPricing.js';

const router = Router();

router.post('/quote', async (req, res, next) => {
  try {
    const body = z
      .object({
        unitId: z.string().uuid(),
        selections: z
          .array(z.object({ surfaceId: z.string().uuid(), finishId: z.string().min(1) }))
          .max(50),
      })
      .parse(req.body);

    const unit = await prisma.unit.findFirst({ where: { id: body.unitId, published: true } });
    if (!unit) return res.status(404).json({ error: 'UNIT_NOT_FOUND' });

    const priced = await computeUnitSelections(prisma, unit.id, body.selections);
    res.json({
      totalUpgradePaise: priced.total.toString(),
      currency: 'INR',
      breakdown: priced.breakdown,
      taxesIncluded: false,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
