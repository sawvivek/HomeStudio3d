export type PriceLine = {
  surfaceId: string;
  areaSqFt: number;
  selectedPricePaise: bigint;
  defaultPricePaise: bigint;
  pricingType: 'PER_SQFT' | 'FIXED';
};

/** All monetary inputs are integer paise. Per-square-foot rates are paise/sq ft. */
export function calculateLineUpgrade(line: PriceLine): bigint {
  const difference = line.selectedPricePaise - line.defaultPricePaise;
  if (difference <= 0n) return 0n;
  if (line.pricingType === 'FIXED') return difference;
  if (!Number.isFinite(line.areaSqFt) || line.areaSqFt < 0) {
    throw new Error(`Invalid area for surface ${line.surfaceId}`);
  }
  // Round once to the nearest paise, avoiding floating-point money arithmetic.
  return BigInt(Math.round(Number(difference) * line.areaSqFt));
}

export function calculateUpgrade(lines: PriceLine[]): bigint {
  return lines.reduce((sum, line) => sum + calculateLineUpgrade(line), 0n);
}
