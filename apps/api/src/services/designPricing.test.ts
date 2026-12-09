import test from 'node:test';
import assert from 'node:assert/strict';
import { computeUnitSelections } from './designPricing.js';

function mockDb(surfaces: any[]) {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    surface: {
      findMany: async () => {
        calls += 1;
        return surfaces;
      },
    } as any,
  };
}

test('computeUnitSelections calculates upgrades in a single batched query', async () => {
  const db = mockDb([
    {
      id: 'surf-floor',
      name: 'Living Floor',
      areaSqFt: 280,
      defaultFinish: { id: 'fin-def-floor', pricePaise: 6000n },
      compatible: [
        {
          finishId: 'fin-marble',
          finish: {
            id: 'fin-marble',
            name: 'Italian Marble',
            pricePaise: 31000n,
            pricingType: 'PER_SQFT',
            active: true,
          },
        },
      ],
    },
    {
      id: 'surf-cab',
      name: 'Kitchen Cabinets',
      areaSqFt: 1,
      defaultFinish: { id: 'fin-def-cab', pricePaise: 9000000n },
      compatible: [
        {
          finishId: 'fin-acrylic',
          finish: {
            id: 'fin-acrylic',
            name: 'Acrylic Cabinets',
            pricePaise: 12500000n,
            pricingType: 'FIXED',
            active: true,
          },
        },
      ],
    },
  ]);

  const result = await computeUnitSelections(db, 'unit-1', [
    { surfaceId: 'surf-floor', finishId: 'fin-marble' },
    { surfaceId: 'surf-cab', finishId: 'fin-acrylic' },
  ]);

  assert.equal(db.calls, 1);
  // (31000 - 6000) * 280 = 7,000,000 paise; + (12,500,000 - 9,000,000) = 10,500,000 paise
  assert.equal(result.total, 10500000n);
  assert.equal(result.rows.length, 2);
  assert.equal(result.breakdown[0]?.upgradePaise, '7000000');
  assert.equal(result.breakdown[1]?.upgradePaise, '3500000');
});

test('computeUnitSelections rejects duplicate surfaces', async () => {
  const db = mockDb([]);
  await assert.rejects(
    computeUnitSelections(db, 'unit-1', [
      { surfaceId: 'surf-1', finishId: 'fin-1' },
      { surfaceId: 'surf-1', finishId: 'fin-2' },
    ]),
    (err: any) => err.code === 'DUPLICATE_SURFACE' && err.status === 400
  );
  assert.equal(db.calls, 0);
});

test('computeUnitSelections rejects disabled finishes', async () => {
  const db = mockDb([
    {
      id: 'surf-1',
      name: 'Floor',
      areaSqFt: 100,
      defaultFinish: null,
      compatible: [
        {
          finishId: 'fin-disabled',
          finish: {
            id: 'fin-disabled',
            name: 'Discontinued Slate',
            pricePaise: 10000n,
            pricingType: 'PER_SQFT',
            active: false,
          },
        },
      ],
    },
  ]);

  await assert.rejects(
    computeUnitSelections(db, 'unit-1', [{ surfaceId: 'surf-1', finishId: 'fin-disabled' }]),
    (err: any) => err.code === 'FINISH_UNAVAILABLE' && err.status === 422
  );
});

test('computeUnitSelections rejects incompatible surface or finish pairs', async () => {
  const db = mockDb([
    {
      id: 'surf-1',
      name: 'Floor',
      areaSqFt: 100,
      defaultFinish: null,
      compatible: [],
    },
  ]);

  await assert.rejects(
    computeUnitSelections(db, 'unit-1', [{ surfaceId: 'surf-1', finishId: 'fin-wrong' }]),
    (err: any) => err.code === 'INVALID_FINISH_FOR_SURFACE' && err.status === 422
  );
});
