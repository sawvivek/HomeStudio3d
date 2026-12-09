export type UnitItem = {
  id: string;
  name: string;
  configuration: string;
  areaSqFt: number;
  basePricePaise: string;
};

export type ProjectItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  location: string;
  units: UnitItem[];
};

export type FinishItem = {
  id: string;
  name: string;
  category: string;
  colorHex: string | null;
  pricePaise: string;
  pricingType: 'PER_SQFT' | 'FIXED';
};

export const ROOMS_BY_CONFIG: Record<string, string[]> = {
  '1 BHK': ['Living & Dining', 'Kitchen', 'Master Bedroom', 'Bathroom'],
  '2 BHK': ['Living & Dining', 'Kitchen', 'Master Bedroom', 'Bedroom 2', 'Bathroom'],
  '3 BHK': ['Living & Dining', 'Kitchen', 'Master Bedroom', 'Bedroom 2', 'Bedroom 3', 'Bathroom'],
};

export const CATEGORY_ORDER = ['FLOOR', 'WALL', 'CABINET', 'COUNTERTOP', 'BACKSPLASH'];

export const CATEGORY_NAMES: Record<string, string> = {
  FLOOR: 'Flooring',
  WALL: 'Wall paint',
  CABINET: 'Kitchen cabinets',
  COUNTERTOP: 'Countertops',
  BACKSPLASH: 'Backsplashes',
};

export function formatInrFromPaise(paise: string | number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(paise) / 100);
}

export function groupFinishSamples(finishes: FinishItem[], perCategory: number) {
  const groups: { category: string; label: string; items: FinishItem[] }[] = [];
  for (const cat of CATEGORY_ORDER) {
    const items = finishes.filter((f) => f.category === cat).slice(0, perCategory);
    if (items.length) {
      groups.push({ category: cat, label: CATEGORY_NAMES[cat] ?? cat, items });
    }
  }
  return groups;
}
