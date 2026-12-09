export type Role = 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';
export type PricingType = 'PER_SQFT' | 'FIXED';
export type FinishCategory = 'FLOOR' | 'WALL' | 'CABINET' | 'COUNTERTOP' | 'BACKSPLASH';
export type AdminTab = 'overview' | 'finishes' | 'users' | 'projects' | 'analytics';

export type AdminMetrics = {
  projects: number;
  units: number;
  buyers: number;
  designs: number;
  confirmed: number;
};

export type ActorInfo = { id: string; name: string; email: string; role: Role } | null;

export type AuditLogItem = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actor?: ActorInfo;
};

export type AdminFinish = {
  id: string;
  name: string;
  category: FinishCategory | string;
  colorHex: string | null;
  pricePaise: string;
  pricingType: PricingType;
  active: boolean;
  _count?: { selections: number };
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  _count?: { designs: number; salesAssignments: number; assignedBySales: number };
};

export type SalesAssignmentItem = {
  id: string;
  salesId: string;
  buyerId: string;
  createdAt: string;
  sales: { id: string; name: string; email: string };
  buyer: { id: string; name: string; email: string };
};

export type AdminUnit = {
  id: string;
  name: string;
  configuration: string;
  areaSqFt: number;
  basePricePaise: string;
  published: boolean;
  _count?: { designs: number };
};

export type AdminProject = {
  id: string;
  name: string;
  slug: string;
  description: string;
  location: string;
  published: boolean;
  units: AdminUnit[];
};

export type AdminDesign = {
  id: string;
  name: string;
  status: 'DRAFT' | 'CONFIRMED';
  totalUpgradePaise: string;
  basePriceSnapshotPaise: string;
  updatedAt: string;
  user: { id: string; name: string; email: string };
  unit: { id: string; name: string; configuration: string; project: { name: string } };
};

export type AnalyticsData = {
  designs: number;
  confirmedCount?: number;
  averageUpgradePaise: string;
  mostSelected: {
    id?: string;
    finishId?: string;
    name?: string;
    category?: string;
    colorHex?: string | null;
    count: number;
  }[];
};

export const CATEGORIES: FinishCategory[] = ['FLOOR', 'WALL', 'CABINET', 'COUNTERTOP', 'BACKSPLASH'];

export const CATEGORY_LABEL: Record<string, string> = {
  FLOOR: 'Flooring',
  WALL: 'Wall paint',
  CABINET: 'Cabinet',
  COUNTERTOP: 'Countertop',
  BACKSPLASH: 'Backsplash',
};

export const ROLE_DISPLAY: Record<Role, string> = {
  BUYER: 'Buyer',
  SALES_EXECUTIVE: 'Seller',
  ADMIN: 'Admin',
};

export const moneyFromPaise = (paise: string | number | bigint) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
