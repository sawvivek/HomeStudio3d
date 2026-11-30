import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../server.js';
import { calculateLineUpgrade } from '../services/pricing.js';
const router = Router();
router.post('/quote', async (req, res, next) => {
  try {
    const body = z.object({ unitId: z.string().uuid(), selections: z.array(z.object({ surfaceId: z.string().uuid(), finishId: z.string().min(1) })).max(50) }).parse(req.body);
    if (new Set(body.selections.map(s => s.surfaceId)).size !== body.selections.length) return res.status(400).json({ error: 'DUPLICATE_SURFACE' });
    const unit = await prisma.unit.findFirst({ where: { id: body.unitId, published: true } });
    if (!unit) return res.status(404).json({ error: 'UNIT_NOT_FOUND' });
    const breakdown = [];
    let total = 0n;
    for (const selection of body.selections) {
      const surface = await prisma.surface.findFirst({ where: { id: selection.surfaceId, room: { unitId: unit.id } }, include: { compatible: { where: { finishId: selection.finishId }, include: { finish: true } } } });
      const finish = surface?.compatible[0]?.finish;
      if (!surface || !finish) return res.status(422).json({ error: 'INVALID_FINISH_FOR_SURFACE', surfaceId: selection.surfaceId });
      if (!finish.active) return res.status(422).json({ error: 'FINISH_UNAVAILABLE', surfaceId: selection.surfaceId });
      const defaultFinish = surface.defaultFinishId ? await prisma.finish.findUnique({ where: { id: surface.defaultFinishId } }) : null;
      const upgradePaise = calculateLineUpgrade({ surfaceId: surface.id, areaSqFt: surface.areaSqFt, selectedPricePaise: finish.pricePaise, defaultPricePaise: defaultFinish?.pricePaise ?? 0n, pricingType: finish.pricingType });
      total += upgradePaise;
      breakdown.push({ surfaceId: surface.id, surfaceName: surface.name, finishName: finish.name, upgradePaise: upgradePaise.toString() });
    }
    res.json({ totalUpgradePaise: total.toString(), currency: 'INR', breakdown, taxesIncluded: false });
  } catch (e) { next(e); }
});
export default router;
