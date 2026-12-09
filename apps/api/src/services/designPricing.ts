import type { PrismaClient } from '@prisma/client';
import { calculateLineUpgrade } from './pricing.js';

export type SelectionInput = {
  surfaceId: string;
  finishId: string;
};

export type PricedBreakdownItem = {
  surfaceId: string;
  surfaceName: string;
  finishName: string;
  upgradePaise: string;
};

export type PricedSelectionsResult = {
  rows: { surfaceId: string; finishId: string; priceSnapshotPaise: bigint }[];
  breakdown: PricedBreakdownItem[];
  total: bigint;
};

/**
 * Computes authoritative line-item upgrades for a unit in a single batched surface lookup,
 * validating uniqueness, surface-to-unit ownership, compatibility, and finish availability.
 */
export async function computeUnitSelections(
  db: Pick<PrismaClient, 'surface'>,
  unitId: string,
  selections: SelectionInput[]
): Promise<PricedSelectionsResult> {
  if (new Set(selections.map((s) => s.surfaceId)).size !== selections.length) {
    throw Object.assign(new Error('A surface can only be selected once.'), {
      status: 400,
      code: 'DUPLICATE_SURFACE',
    });
  }

  if (selections.length === 0) {
    return { rows: [], breakdown: [], total: 0n };
  }

  const surfaceIds = selections.map((s) => s.surfaceId);
  const finishIds = [...new Set(selections.map((s) => s.finishId))];

  const surfaces = await db.surface.findMany({
    where: { id: { in: surfaceIds }, room: { unitId } },
    include: {
      defaultFinish: true,
      compatible: {
        where: { finishId: { in: finishIds } },
        include: { finish: true },
      },
    },
  });

  const surfaceById = new Map(surfaces.map((s) => [s.id, s]));
  const rows: { surfaceId: string; finishId: string; priceSnapshotPaise: bigint }[] = [];
  const breakdown: PricedBreakdownItem[] = [];
  let total = 0n;

  for (const choice of selections) {
    const surface = surfaceById.get(choice.surfaceId);
    const selected = surface?.compatible.find((c) => c.finishId === choice.finishId)?.finish;
    if (!surface || !selected) {
      throw Object.assign(new Error('This finish is not compatible with the selected surface.'), {
        status: 422,
        code: 'INVALID_FINISH_FOR_SURFACE',
      });
    }
    if (!selected.active) {
      throw Object.assign(new Error('This finish is no longer available.'), {
        status: 422,
        code: 'FINISH_UNAVAILABLE',
      });
    }

    const upgrade = calculateLineUpgrade({
      surfaceId: surface.id,
      areaSqFt: surface.areaSqFt,
      selectedPricePaise: selected.pricePaise,
      defaultPricePaise: surface.defaultFinish?.pricePaise ?? 0n,
      pricingType: selected.pricingType,
    });

    total += upgrade;
    rows.push({ surfaceId: surface.id, finishId: selected.id, priceSnapshotPaise: upgrade });
    breakdown.push({
      surfaceId: surface.id,
      surfaceName: surface.name,
      finishName: selected.name,
      upgradePaise: upgrade.toString(),
    });
  }

  return { rows, breakdown, total };
}
