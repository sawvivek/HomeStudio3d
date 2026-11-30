import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateUpgrade } from './pricing.js';

test('TC-05: PRD worked example totals exactly INR 1,25,640', () => {
  const total = calculateUpgrade([
    { surfaceId: 'floor_living', areaSqFt: 220, selectedPricePaise: 31000n, defaultPricePaise: 6000n, pricingType: 'PER_SQFT' },
    { surfaceId: 'floor_bed1', areaSqFt: 140, selectedPricePaise: 15000n, defaultPricePaise: 6000n, pricingType: 'PER_SQFT' },
    { surfaceId: 'top_kitchen', areaSqFt: 1, selectedPricePaise: 3800000n, defaultPricePaise: 1800000n, pricingType: 'FIXED' },
    { surfaceId: 'cab_kitchen_base', areaSqFt: 1, selectedPricePaise: 12500000n, defaultPricePaise: 9000000n, pricingType: 'FIXED' },
    { surfaceId: 'wall_living_north', areaSqFt: 380, selectedPricePaise: 800n, defaultPricePaise: 0n, pricingType: 'PER_SQFT' }
  ]);
  assert.equal(total, 12564000n); // paise
});

test('cheaper-than-default finishes do not create a credit', () => {
  assert.equal(calculateUpgrade([{ surfaceId: 'floor', areaSqFt: 100, selectedPricePaise: 500n, defaultPricePaise: 1000n, pricingType: 'PER_SQFT' }]), 0n);
});
