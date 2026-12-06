import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Home,
  Layers,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import AccountHeader, { useCurrentUser } from '../components/AccountHeader';
import { api } from '../lib/api';
import { normalizeHex, resolveColorInput } from '../lib/colorResolver';

type Role = 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';
type PricingType = 'PER_SQFT' | 'FIXED';
type FinishCategory = 'FLOOR' | 'WALL' | 'CABINET' | 'COUNTERTOP' | 'BACKSPLASH';
type AdminTab = 'overview' | 'finishes' | 'users' | 'projects' | 'analytics';

type AdminMetrics = {
  projects: number;
  units: number;
  buyers: number;
  designs: number;
  confirmed: number;
};

type ActorInfo = { id: string; name: string; email: string; role: Role } | null;

type AuditLogItem = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  actor?: ActorInfo;
};

type AdminFinish = {
  id: string;
  name: string;
  category: FinishCategory | string;
  colorHex: string | null;
  pricePaise: string;
  pricingType: PricingType;
  active: boolean;
  _count?: { selections: number };
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  _count?: { designs: number; salesAssignments: number; assignedBySales: number };
};

type SalesAssignmentItem = {
  id: string;
  salesId: string;
  buyerId: string;
  createdAt: string;
  sales: { id: string; name: string; email: string };
  buyer: { id: string; name: string; email: string };
};

type AdminUnit = {
  id: string;
  name: string;
  configuration: string;
  areaSqFt: number;
  basePricePaise: string;
  published: boolean;
  _count?: { designs: number };
};

type AdminProject = {
  id: string;
  name: string;
  slug: string;
  description: string;
  location: string;
  published: boolean;
  units: AdminUnit[];
};

type AdminDesign = {
  id: string;
  name: string;
  status: 'DRAFT' | 'CONFIRMED';
  totalUpgradePaise: string;
  basePriceSnapshotPaise: string;
  updatedAt: string;
  user: { id: string; name: string; email: string };
  unit: { id: string; name: string; configuration: string; project: { name: string } };
};

type AnalyticsData = {
  designs: number;
  confirmedCount?: number;
  averageUpgradePaise: string;
  mostSelected: { id?: string; finishId?: string; name?: string; category?: string; colorHex?: string | null; count: number }[];
};

const CATEGORIES: FinishCategory[] = ['FLOOR', 'WALL', 'CABINET', 'COUNTERTOP', 'BACKSPLASH'];

const CATEGORY_LABEL: Record<string, string> = {
  FLOOR: 'Flooring',
  WALL: 'Wall paint',
  CABINET: 'Cabinet',
  COUNTERTOP: 'Countertop',
  BACKSPLASH: 'Backsplash',
};

const ROLE_DISPLAY: Record<Role, string> = {
  BUYER: 'Buyer',
  SALES_EXECUTIVE: 'Seller',
  ADMIN: 'Admin',
};

const moneyFromPaise = (paise: string | number | bigint) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

function errorMessage(err: unknown, fallback: string) {
  if (isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    return data?.message ?? data?.error ?? fallback;
  }
  return fallback;
}

export default function AdminDashboard() {
  const { data: currentUser } = useCurrentUser();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [finishes, setFinishes] = useState<AdminFinish[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [assignments, setAssignments] = useState<SalesAssignmentItem[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [designs, setDesigns] = useState<AdminDesign[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  // Finish creation form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<FinishCategory>('FLOOR');
  const [newColorInput, setNewColorInput] = useState('#c9bda8');
  const [newPriceInr, setNewPriceInr] = useState('0');
  const [newType, setNewType] = useState<PricingType>('PER_SQFT');
  const [addingFinish, setAddingFinish] = useState(false);

  // Finish filter & inline edit state
  const [finishSearch, setFinishSearch] = useState('');
  const [finishCategoryFilter, setFinishCategoryFilter] = useState<string>('ALL');
  const [finishStatusFilter, setFinishStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [editingFinishId, setEditingFinishId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<FinishCategory>('FLOOR');
  const [editColorInput, setEditColorInput] = useState('#c9bda8');
  const [editPriceInr, setEditPriceInr] = useState('0');
  const [editType, setEditType] = useState<PricingType>('PER_SQFT');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Users & Seller assignments state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | Role>('ALL');
  const [selectedSalesId, setSelectedSalesId] = useState('');
  const [selectedBuyerId, setSelectedBuyerId] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Projects, Units & Designs state
  const [showNewProject, setShowNewProject] = useState(false);
  const [projName, setProjName] = useState('');
  const [projSlug, setProjSlug] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [unitDraftPrices, setUnitDraftPrices] = useState<Record<string, string>>({});
  const [unitDraftAreas, setUnitDraftAreas] = useState<Record<string, string>>({});
  const [designFilter, setDesignFilter] = useState<'ALL' | 'DRAFT' | 'CONFIRMED'>('ALL');
  const [designSearch, setDesignSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const flashSuccess = (msg: string) => {
    setError('');
    setNotice(msg);
  };

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [dashRes, finRes, usrRes, assignRes, projRes, desRes, anaRes, logRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/finishes'),
        api.get('/admin/users'),
        api.get('/admin/sales-assignments'),
        api.get('/admin/projects'),
        api.get('/sales/designs'),
        api.get('/admin/analytics'),
        api.get('/admin/audit-logs'),
      ]);
      setMetrics(dashRes.data.metrics);
      setRecentLogs(dashRes.data.recent ?? []);
      setFinishes(finRes.data.finishes ?? []);
      const fetchedUsers: AdminUser[] = usrRes.data.users ?? [];
      setUsers(fetchedUsers);
      setAssignments(assignRes.data.assignments ?? []);
      const fetchedProjects: AdminProject[] = projRes.data.projects ?? [];
      setProjects(fetchedProjects);

      const priceMap: Record<string, string> = {};
      const areaMap: Record<string, string> = {};
      for (const p of fetchedProjects) {
        for (const u of p.units) {
          priceMap[u.id] = String(Math.round(Number(u.basePricePaise) / 100));
          areaMap[u.id] = String(u.areaSqFt);
        }
      }
      setUnitDraftPrices(priceMap);
      setUnitDraftAreas(areaMap);
      setDesigns(desRes.data.designs ?? []);
      setAnalytics(anaRes.data);
      setAuditLogs(logRes.data.logs ?? []);

      const firstSeller = fetchedUsers.find((u) => u.role === 'SALES_EXECUTIVE');
      const firstBuyer = fetchedUsers.find((u) => u.role === 'BUYER');
      setSelectedSalesId((prev) => prev || firstSeller?.id || '');
      setSelectedBuyerId((prev) => prev || firstBuyer?.id || '');
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'Admin access is required. Sign in with an Admin account.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const resolvedNewHex = useMemo(() => {
    const resolved = resolveColorInput(newColorInput);
    return resolved?.hex ?? normalizeHex(newColorInput);
  }, [newColorInput]);

  const resolvedEditHex = useMemo(() => {
    const resolved = resolveColorInput(editColorInput);
    return resolved?.hex ?? normalizeHex(editColorInput);
  }, [editColorInput]);

  async function addFinish(e: FormEvent) {
    e.preventDefault();
    setAddingFinish(true);
    try {
      const r = await api.post('/admin/finishes', {
        name: newName.trim(),
        category: newCategory,
        colorHex: resolvedNewHex,
        pricePaise: Math.max(0, Math.round(Number(newPriceInr) * 100)),
        pricingType: newType,
        active: true,
      });
      setFinishes((prev) => [r.data.finish, ...prev]);
      setNewName('');
      setNewPriceInr('0');
      flashSuccess(`Added finish "${r.data.finish.name}" (${resolvedNewHex}).`);
    } catch (err) {
      setError(errorMessage(err, 'Could not add finish. Check name, hex colour, and price.'));
    } finally {
      setAddingFinish(false);
    }
  }

  function startEditFinish(f: AdminFinish) {
    setEditingFinishId(f.id);
    setEditName(f.name);
    setEditCategory((CATEGORIES.includes(f.category as FinishCategory) ? f.category : 'FLOOR') as FinishCategory);
    setEditColorInput(normalizeHex(f.colorHex));
    setEditPriceInr(String(Number(f.pricePaise) / 100));
    setEditType(f.pricingType);
  }

  async function saveFinishEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingFinishId) return;
    setBusyId(editingFinishId);
    try {
      const r = await api.patch(`/admin/finishes/${editingFinishId}`, {
        name: editName.trim(),
        category: editCategory,
        colorHex: resolvedEditHex,
        pricePaise: Math.max(0, Math.round(Number(editPriceInr) * 100)),
        pricingType: editType,
      });
      setFinishes((prev) => prev.map((x) => (x.id === editingFinishId ? r.data.finish : x)));
      setEditingFinishId(null);
      flashSuccess(`Updated finish "${r.data.finish.name}".`);
    } catch (err) {
      setError(errorMessage(err, 'Could not update finish.'));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleFinish(f: AdminFinish) {
    setBusyId(f.id);
    try {
      const r = await api.patch(`/admin/finishes/${f.id}`, { active: !f.active });
      setFinishes((prev) => prev.map((x) => (x.id === f.id ? r.data.finish : x)));
      flashSuccess(`${f.name} is now ${!f.active ? 'active' : 'disabled'}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not toggle finish status.'));
    } finally {
      setBusyId(null);
    }
  }

  async function archiveFinish(f: AdminFinish) {
    setBusyId(f.id);
    try {
      await api.delete(`/admin/finishes/${f.id}`);
      setFinishes((prev) => prev.map((x) => (x.id === f.id ? { ...x, active: false } : x)));
      flashSuccess(`Archived "${f.name}".`);
    } catch (err) {
      setError(errorMessage(err, 'Cannot remove this finish while it is in use.'));
    } finally {
      setBusyId(null);
    }
  }

  async function changeUserRole(userId: string, role: Role) {
    setBusyId(userId);
    try {
      const r = await api.patch(`/admin/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((u) => (u.id === userId ? r.data.user : u)));
      flashSuccess(`Changed ${r.data.user.name}'s role to ${ROLE_DISPLAY[role]}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not update user role.'));
    } finally {
      setBusyId(null);
    }
  }

  async function createAssignment(e: FormEvent) {
    e.preventDefault();
    if (!selectedSalesId || !selectedBuyerId) return;
    setAssigning(true);
    try {
      const r = await api.post('/admin/sales-assignments', {
        salesId: selectedSalesId,
        buyerId: selectedBuyerId,
      });
      setAssignments((prev) => {
        const filtered = prev.filter((a) => a.id !== r.data.assignment.id);
        return [r.data.assignment, ...filtered];
      });
      flashSuccess(`Assigned ${r.data.assignment.buyer.name} to ${r.data.assignment.sales.name}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not create assignment.'));
    } finally {
      setAssigning(false);
    }
  }

  async function removeAssignment(id: string) {
    setBusyId(id);
    try {
      await api.delete(`/admin/sales-assignments/${id}`);
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      flashSuccess('Removed seller assignment.');
    } catch (err) {
      setError(errorMessage(err, 'Could not remove assignment.'));
    } finally {
      setBusyId(null);
    }
  }

  async function createProject(e: FormEvent) {
    e.preventDefault();
    setBusyId('new-project');
    try {
      const r = await api.post('/admin/projects', {
        name: projName.trim(),
        slug: projSlug.trim().toLowerCase(),
        location: projLocation.trim(),
        description: projDesc.trim(),
        published: false,
      });
      setProjects((prev) => [...prev, r.data.project]);
      setProjName('');
      setProjSlug('');
      setProjLocation('');
      setProjDesc('');
      setShowNewProject(false);
      flashSuccess(`Created project "${r.data.project.name}".`);
    } catch (err) {
      setError(errorMessage(err, 'Could not create project.'));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleProjectPublished(p: AdminProject) {
    setBusyId(p.id);
    try {
      const r = await api.patch(`/admin/projects/${p.id}`, { published: !p.published });
      setProjects((prev) => prev.map((x) => (x.id === p.id ? r.data.project : x)));
      flashSuccess(`${p.name} is now ${!p.published ? 'published' : 'hidden'}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not update project status.'));
    } finally {
      setBusyId(null);
    }
  }

  async function saveUnit(unit: AdminUnit, nextPublished?: boolean) {
    setBusyId(unit.id);
    try {
      const priceInr = Number(unitDraftPrices[unit.id] ?? Number(unit.basePricePaise) / 100);
      const areaSqFt = Number(unitDraftAreas[unit.id] ?? unit.areaSqFt);
      const r = await api.patch(`/admin/units/${unit.id}`, {
        basePricePaise: Math.max(0, Math.round(priceInr * 100)),
        areaSqFt,
        ...(nextPublished !== undefined ? { published: nextPublished } : {}),
      });
      setProjects((prev) =>
        prev.map((p) => ({
          ...p,
          units: p.units.map((u) => (u.id === unit.id ? r.data.unit : u)),
        }))
      );
      flashSuccess(`Updated unit ${unit.configuration} ${unit.name}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not update unit.'));
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDesign(d: AdminDesign) {
    setBusyId(d.id);
    try {
      await api.post(`/designs/${d.id}/confirm`);
      setDesigns((prev) => prev.map((x) => (x.id === d.id ? { ...x, status: 'CONFIRMED' } : x)));
      flashSuccess(`Confirmed design "${d.name}".`);
    } catch (err) {
      setError(errorMessage(err, 'Could not confirm design.'));
    } finally {
      setBusyId(null);
    }
  }

  const filteredFinishes = useMemo(() => {
    const q = finishSearch.trim().toLowerCase();
    return finishes.filter((f) => {
      if (finishCategoryFilter !== 'ALL' && f.category !== finishCategoryFilter) return false;
      if (finishStatusFilter === 'ACTIVE' && !f.active) return false;
      if (finishStatusFilter === 'DISABLED' && f.active) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || (f.colorHex ?? '').toLowerCase().includes(q);
    });
  }, [finishes, finishSearch, finishCategoryFilter, finishStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, userSearch, userRoleFilter]);

  const sellers = useMemo(() => users.filter((u) => u.role === 'SALES_EXECUTIVE'), [users]);
  const buyers = useMemo(() => users.filter((u) => u.role === 'BUYER'), [users]);

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    return designs.filter((d) => {
      if (designFilter !== 'ALL' && d.status !== designFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.user.name.toLowerCase().includes(q) ||
        d.user.email.toLowerCase().includes(q) ||
        d.unit.name.toLowerCase().includes(q)
      );
    });
  }, [designs, designFilter, designSearch]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        (l.actor?.name ?? '').toLowerCase().includes(q) ||
        (l.actor?.email ?? '').toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const maxSelectedCount = useMemo(
    () => Math.max(1, ...(analytics?.mostSelected.map((m) => m.count) ?? [1])),
    [analytics]
  );

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
          Open 3D studio
        </Link>
      </AccountHeader>

      <main className="page">
        <div className="admin-workspace">
          <section className="admin-welcome">
            <div className="admin-welcome-copy">
              <div className="admin-welcome-mark">
                <ShieldCheck size={14} /> ADMIN CONSOLE
              </div>
              <h2>Studio Admin Workspace</h2>
              <p>
                Manage finishes, pricing, buyer &amp; seller accounts, unit availability, design confirmations, and live
                studio analytics in one place.
              </p>
            </div>
            <button
              type="button"
              className="admin-refresh"
              onClick={() => loadAll(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
              {refreshing ? 'Refreshing…' : 'Refresh data'}
            </button>
          </section>

          <nav className="admin-tabs" aria-label="Admin sections">
            <button type="button" className={`admin-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
              <Sparkles size={14} /> Overview
            </button>
            <button type="button" className={`admin-tab ${tab === 'finishes' ? 'active' : ''}`} onClick={() => setTab('finishes')}>
              <Palette size={14} /> Finishes <span className="admin-tab-count">{finishes.length}</span>
            </button>
            <button type="button" className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
              <Users size={14} /> Users &amp; Sellers <span className="admin-tab-count">{users.length}</span>
            </button>
            <button type="button" className={`admin-tab ${tab === 'projects' ? 'active' : ''}`} onClick={() => setTab('projects')}>
              <Building2 size={14} /> Projects &amp; Designs <span className="admin-tab-count">{designs.length}</span>
            </button>
            <button type="button" className={`admin-tab ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>
              <Activity size={14} /> Analytics &amp; Logs <span className="admin-tab-count">{auditLogs.length}</span>
            </button>
          </nav>

          {error && (
            <div className="feature admin-alert" role="alert" style={{ borderColor: '#efc4c4', background: '#fff7f7', color: '#9c2b2b' }}>
              {error}
            </div>
          )}
          {notice && (
            <div className="feature admin-success" role="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span>{notice}</span>
              <button type="button" className="link-button" onClick={() => setNotice('')} aria-label="Dismiss message">
                <X size={14} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="admin-panel">
              <p className="muted">Loading admin workspace…</p>
            </div>
          ) : (
            <>
              {/* ==================== OVERVIEW TAB ==================== */}
              {tab === 'overview' && metrics && (
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h2>Studio Overview</h2>
                      <p className="muted">Live metrics across residential projects, apartment units, and buyer customizations.</p>
                    </div>
                    <span className="admin-updated">
                      <span /> Live database
                    </span>
                  </div>

                  <div className="admin-metrics">
                    <div className="admin-metric-card">
                      <div className="admin-metric-icon sand">
                        <Building2 size={16} />
                      </div>
                      <span className="muted">Projects</span>
                      <strong>{metrics.projects}</strong>
                    </div>
                    <div className="admin-metric-card">
                      <div className="admin-metric-icon blue">
                        <Home size={16} />
                      </div>
                      <span className="muted">Units</span>
                      <strong>{metrics.units}</strong>
                    </div>
                    <div className="admin-metric-card">
                      <div className="admin-metric-icon green">
                        <Users size={16} />
                      </div>
                      <span className="muted">Buyers</span>
                      <strong>{metrics.buyers}</strong>
                    </div>
                    <div className="admin-metric-card">
                      <div className="admin-metric-icon plum">
                        <Layers size={16} />
                      </div>
                      <span className="muted">Saved designs</span>
                      <strong>{metrics.designs}</strong>
                    </div>
                    <div className="admin-metric-card">
                      <div className="admin-metric-icon rose">
                        <CheckCircle2 size={16} />
                      </div>
                      <span className="muted">Confirmed</span>
                      <strong>{metrics.confirmed}</strong>
                    </div>
                  </div>

                  <div className="admin-overview-grid">
                    <div className="admin-content-card">
                      <div className="admin-card-heading">
                        <h3>Recent activity</h3>
                        <button type="button" className="link-button" onClick={() => setTab('analytics')}>
                          View all
                        </button>
                      </div>
                      {recentLogs.length === 0 ? (
                        <p className="muted admin-empty-copy">No audit events recorded yet.</p>
                      ) : (
                        <ul className="admin-activity-list">
                          {recentLogs.map((log) => (
                            <li key={log.id}>
                              <span className="activity-dot" />
                              <span>
                                <strong>{log.action.replaceAll('_', ' ').toLowerCase()}</strong>
                                <small>
                                  {log.entity}
                                  {log.actor ? ` · by ${log.actor.name}` : ''} · {formatDate(log.createdAt)}
                                </small>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="admin-content-card admin-quick-actions">
                      <h3>Quick actions</h3>
                      <button type="button" onClick={() => setTab('finishes')}>
                        <Palette size={15} /> Add or edit finishes <ChevronRight size={14} />
                      </button>
                      <button type="button" onClick={() => setTab('users')}>
                        <UserCheck size={15} /> Assign buyers to sellers <ChevronRight size={14} />
                      </button>
                      <button type="button" onClick={() => setTab('projects')}>
                        <Building2 size={15} /> Manage unit pricing &amp; designs <ChevronRight size={14} />
                      </button>
                      <button type="button" onClick={() => setTab('analytics')}>
                        <ClipboardList size={15} /> View analytics &amp; audit logs <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* ==================== FINISHES TAB ==================== */}
              {tab === 'finishes' && (
                <section className="admin-panel">
                  <div className="admin-panel-heading">
                    <div>
                      <h2>Finish Catalogue</h2>
                      <p className="muted">Add, edit, price, filter, and activate or archive apartment surface finishes.</p>
                    </div>
                    <span className="admin-total">{finishes.length} finishes</span>
                  </div>

                  <form className="admin-add-finish" onSubmit={addFinish}>
                    <div className="admin-form-heading">
                      <span className="admin-add-icon">
                        <Plus size={15} />
                      </span>
                      <span>
                        <strong>Add a new colour / finish</strong>
                        <small>Type a hex code (#7b9e87) or colour name (Sage Green) — applies to all matching room surfaces</small>
                      </span>
                    </div>
                    <div className="finish-form-grid admin-finish-create-grid">
                      <input
                        placeholder="Finish name (e.g. Warm Travertine)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                      />
                      <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as FinishCategory)}>
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_LABEL[c]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="color"
                        aria-label="Colour picker"
                        value={resolvedNewHex}
                        onChange={(e) => setNewColorInput(e.target.value)}
                      />
                      <input
                        placeholder="Colour name or #hex"
                        value={newColorInput}
                        onChange={(e) => setNewColorInput(e.target.value)}
                        title={`Resolved hex: ${resolvedNewHex}`}
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Price (INR)"
                        value={newPriceInr}
                        onChange={(e) => setNewPriceInr(e.target.value)}
                        required
                      />
                      <select value={newType} onChange={(e) => setNewType(e.target.value as PricingType)}>
                        <option value="PER_SQFT">Per sq. ft.</option>
                        <option value="FIXED">Fixed price</option>
                      </select>
                      <button type="submit" className="primary" disabled={addingFinish}>
                        <Plus size={14} /> {addingFinish ? 'Adding…' : 'Add finish'}
                      </button>
                    </div>
                  </form>

                  {editingFinishId && (
                    <form className="admin-add-finish" style={{ borderColor: '#ccb79d', background: '#fdf9f2' }} onSubmit={saveFinishEdit}>
                      <div className="admin-form-heading" style={{ justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="admin-finish-swatch" style={{ width: 28, height: 28, background: resolvedEditHex }} />
                          <span>
                            <strong>Editing finish: {editName}</strong>
                            <small>Preview hex: {resolvedEditHex}</small>
                          </span>
                        </div>
                        <button type="button" className="secondary" onClick={() => setEditingFinishId(null)}>
                          Cancel
                        </button>
                      </div>
                      <div className="finish-form-grid admin-finish-create-grid">
                        <input value={editName} onChange={(e) => setEditName(e.target.value)} required />
                        <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as FinishCategory)}>
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {CATEGORY_LABEL[c]}
                            </option>
                          ))}
                        </select>
                        <input type="color" value={resolvedEditHex} onChange={(e) => setEditColorInput(e.target.value)} />
                        <input value={editColorInput} onChange={(e) => setEditColorInput(e.target.value)} placeholder="Colour name or #hex" />
                        <input type="number" min="0" step="0.01" value={editPriceInr} onChange={(e) => setEditPriceInr(e.target.value)} required />
                        <select value={editType} onChange={(e) => setEditType(e.target.value as PricingType)}>
                          <option value="PER_SQFT">Per sq. ft.</option>
                          <option value="FIXED">Fixed price</option>
                        </select>
                        <button type="submit" className="primary" disabled={busyId === editingFinishId}>
                          {busyId === editingFinishId ? 'Saving…' : 'Save changes'}
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
                    <div className="admin-category-filters">
                      <button
                        type="button"
                        className={finishCategoryFilter === 'ALL' ? 'active' : ''}
                        onClick={() => setFinishCategoryFilter('ALL')}
                      >
                        All ({finishes.length})
                      </button>
                      {CATEGORIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={finishCategoryFilter === c ? 'active' : ''}
                          onClick={() => setFinishCategoryFilter(c)}
                        >
                          {CATEGORY_LABEL[c]}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <select
                        className="admin-role-select"
                        value={finishStatusFilter}
                        onChange={(e) => setFinishStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'DISABLED')}
                      >
                        <option value="ALL">All statuses</option>
                        <option value="ACTIVE">Active only</option>
                        <option value="DISABLED">Disabled only</option>
                      </select>
                      <div className="admin-search compact" style={{ position: 'relative' }}>
                        <input
                          placeholder="Search finish or #hex…"
                          value={finishSearch}
                          onChange={(e) => setFinishSearch(e.target.value)}
                          style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
                        />
                      </div>
                    </div>
                  </div>

                  {filteredFinishes.length === 0 ? (
                    <div className="admin-no-results">No finishes match your filter.</div>
                  ) : (
                    <div className="admin-finish-grid">
                      {filteredFinishes.map((f) => {
                        const hex = normalizeHex(f.colorHex);
                        const priceText =
                          Number(f.pricePaise) === 0
                            ? 'Included'
                            : `${moneyFromPaise(f.pricePaise)}${f.pricingType === 'PER_SQFT' ? '/sq.ft.' : ' fixed'}`;
                        const usedCount = f._count?.selections ?? 0;
                        return (
                          <div key={f.id} className={`admin-finish-card ${f.active ? '' : 'disabled'}`}>
                            <span className="admin-finish-swatch" style={{ background: hex }} />
                            <span className="admin-finish-info">
                              <span className="admin-finish-category">{CATEGORY_LABEL[f.category] ?? f.category}</span>
                              <strong>{f.name}</strong>
                              <small>
                                {hex} · {priceText}
                                {usedCount > 0 ? ` · ${usedCount} selection${usedCount > 1 ? 's' : ''}` : ''}
                              </small>
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="secondary"
                                style={{ padding: '6px 8px' }}
                                title="Edit finish"
                                onClick={() => startEditFinish(f)}
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                type="button"
                                className={`finish-status-toggle ${f.active ? 'is-active' : ''}`}
                                disabled={busyId === f.id}
                                onClick={() => toggleFinish(f)}
                              >
                                <span />
                                {f.active ? 'Active' : 'Disabled'}
                              </button>
                              {usedCount === 0 && f.active && (
                                <button
                                  type="button"
                                  className="secondary"
                                  style={{ padding: '6px 8px' }}
                                  title="Archive finish"
                                  disabled={busyId === f.id}
                                  onClick={() => archiveFinish(f)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* ==================== USERS & SELLERS TAB ==================== */}
              {tab === 'users' && (
                <section className="admin-panel" style={{ display: 'grid', gap: 22 }}>
                  <div>
                    <div className="admin-panel-heading">
                      <div>
                        <h2>Users &amp; Role Management</h2>
                        <p className="muted">Promote accounts to Seller or Admin, or review all registered Buyer accounts.</p>
                      </div>
                      <span className="admin-total">{users.length} accounts</span>
                    </div>

                    <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
                      <div className="admin-category-filters">
                        {(['ALL', 'BUYER', 'SALES_EXECUTIVE', 'ADMIN'] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            className={userRoleFilter === r ? 'active' : ''}
                            onClick={() => setUserRoleFilter(r)}
                          >
                            {r === 'ALL' ? `All (${users.length})` : ROLE_DISPLAY[r]}
                          </button>
                        ))}
                      </div>
                      <div className="admin-search compact" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Search size={14} className="muted" />
                        <input
                          placeholder="Search name or email…"
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
                        />
                      </div>
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Role</th>
                            <th>Designs</th>
                            <th>Joined</th>
                            <th>Change role</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((u) => {
                            const isSelf = currentUser?.id === u.id;
                            return (
                              <tr key={u.id}>
                                <td>
                                  <div className="admin-user-cell">
                                    <span className="admin-avatar">{u.name.charAt(0).toUpperCase()}</span>
                                    <span>
                                      <strong>
                                        {u.name} {isSelf ? '(You)' : ''}
                                      </strong>
                                      <small>{u.email}</small>
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <span className={`role-badge ${u.role.toLowerCase()}`}>{ROLE_DISPLAY[u.role]}</span>
                                </td>
                                <td>{u._count?.designs ?? 0}</td>
                                <td className="admin-date">{formatDate(u.createdAt)}</td>
                                <td>
                                  <select
                                    className="admin-role-select"
                                    value={u.role}
                                    disabled={busyId === u.id || isSelf}
                                    title={isSelf ? 'You cannot demote your own active Admin session' : 'Change role'}
                                    onChange={(e) => changeUserRole(u.id, e.target.value as Role)}
                                  >
                                    <option value="BUYER">Buyer</option>
                                    <option value="SALES_EXECUTIVE">Seller</option>
                                    <option value="ADMIN">Admin</option>
                                  </select>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredUsers.length === 0 && (
                            <tr>
                              <td colSpan={5} className="admin-no-results">
                                No matching users found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Seller <-> Buyer Assignments */}
                  <div className="admin-content-card">
                    <div className="admin-card-heading">
                      <div>
                        <h3>Seller &amp; Buyer Assignments</h3>
                        <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
                          Assign Buyers to Seller accounts so Sellers can view and confirm their saved designs on `/sales`.
                        </p>
                      </div>
                      <span className="admin-total">{assignments.length} active</span>
                    </div>

                    <form className="admin-assignment-form" onSubmit={createAssignment}>
                      <select
                        className="admin-role-select"
                        value={selectedSalesId}
                        onChange={(e) => setSelectedSalesId(e.target.value)}
                        required
                      >
                        <option value="">Select Seller…</option>
                        {sellers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.email})
                          </option>
                        ))}
                      </select>
                      <ArrowRight size={14} className="muted" />
                      <select
                        className="admin-role-select"
                        value={selectedBuyerId}
                        onChange={(e) => setSelectedBuyerId(e.target.value)}
                        required
                      >
                        <option value="">Select Buyer…</option>
                        {buyers.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.email})
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="primary" disabled={assigning || !selectedSalesId || !selectedBuyerId}>
                        <UserCheck size={14} /> {assigning ? 'Assigning…' : 'Assign buyer'}
                      </button>
                    </form>

                    {assignments.length === 0 ? (
                      <p className="muted admin-empty-copy">No seller-to-buyer assignments created yet.</p>
                    ) : (
                      <div className="admin-table-wrap" style={{ marginTop: 12 }}>
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Seller</th>
                              <th>Buyer</th>
                              <th>Assigned on</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            {assignments.map((a) => (
                              <tr key={a.id}>
                                <td>
                                  <strong>{a.sales.name}</strong>
                                  <div className="muted" style={{ fontSize: 11 }}>{a.sales.email}</div>
                                </td>
                                <td>
                                  <strong>{a.buyer.name}</strong>
                                  <div className="muted" style={{ fontSize: 11 }}>{a.buyer.email}</div>
                                </td>
                                <td className="admin-date">{formatDate(a.createdAt)}</td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    type="button"
                                    className="secondary"
                                    disabled={busyId === a.id}
                                    onClick={() => removeAssignment(a.id)}
                                  >
                                    Unassign
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* ==================== PROJECTS & DESIGNS TAB ==================== */}
              {tab === 'projects' && (
                <section className="admin-panel" style={{ display: 'grid', gap: 22 }}>
                  <div>
                    <div className="admin-panel-heading">
                      <div>
                        <h2>Projects &amp; Unit Pricing</h2>
                        <p className="muted">Publish or hide residential projects and adjust base prices or areas per apartment unit.</p>
                      </div>
                      <button type="button" className="secondary" onClick={() => setShowNewProject((v) => !v)}>
                        <Plus size={14} /> {showNewProject ? 'Close form' : 'New project'}
                      </button>
                    </div>

                    {showNewProject && (
                      <form className="admin-add-finish" onSubmit={createProject}>
                        <div className="finish-form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
                          <input placeholder="Project name" value={projName} onChange={(e) => setProjName(e.target.value)} required />
                          <input placeholder="slug (e.g. skyline-heights)" value={projSlug} onChange={(e) => setProjSlug(e.target.value)} required />
                          <input placeholder="Location (City, State)" value={projLocation} onChange={(e) => setProjLocation(e.target.value)} required />
                          <input placeholder="Short description" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} required />
                          <button type="submit" className="primary" disabled={busyId === 'new-project'}>
                            Create project
                          </button>
                        </div>
                      </form>
                    )}

                    <div style={{ display: 'grid', gap: 14 }}>
                      {projects.map((p) => (
                        <div key={p.id} className="admin-content-card">
                          <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
                            <div>
                              <h3>{p.name}</h3>
                              <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
                                {p.location} · <code>{p.slug}</code>
                              </p>
                            </div>
                            <button
                              type="button"
                              className={`finish-status-toggle ${p.published ? 'is-active' : ''}`}
                              disabled={busyId === p.id}
                              onClick={() => toggleProjectPublished(p)}
                            >
                              <span />
                              {p.published ? 'Published' : 'Hidden'}
                            </button>
                          </div>

                          {p.units.length === 0 ? (
                            <p className="muted admin-empty-copy">No units configured in this project yet.</p>
                          ) : (
                            <div className="admin-table-wrap">
                              <table className="admin-table">
                                <thead>
                                  <tr>
                                    <th>Unit</th>
                                    <th>Area (sq.ft.)</th>
                                    <th>Base price (INR)</th>
                                    <th>Designs</th>
                                    <th>Status</th>
                                    <th>Save</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {p.units.map((u) => (
                                    <tr key={u.id}>
                                      <td>
                                        <strong>
                                          {u.configuration} · {u.name}
                                        </strong>
                                      </td>
                                      <td>
                                        <input
                                          type="number"
                                          min="100"
                                          step="1"
                                          className="admin-unit-input"
                                          value={unitDraftAreas[u.id] ?? String(u.areaSqFt)}
                                          onChange={(e) => setUnitDraftAreas((m) => ({ ...m, [u.id]: e.target.value }))}
                                        />
                                      </td>
                                      <td>
                                        <input
                                          type="number"
                                          min="0"
                                          step="1000"
                                          className="admin-unit-input wide"
                                          value={unitDraftPrices[u.id] ?? String(Math.round(Number(u.basePricePaise) / 100))}
                                          onChange={(e) => setUnitDraftPrices((m) => ({ ...m, [u.id]: e.target.value }))}
                                        />
                                      </td>
                                      <td>{u._count?.designs ?? 0}</td>
                                      <td>
                                        <button
                                          type="button"
                                          className={`finish-status-toggle ${u.published ? 'is-active' : ''}`}
                                          disabled={busyId === u.id}
                                          onClick={() => saveUnit(u, !u.published)}
                                        >
                                          <span />
                                          {u.published ? 'Live' : 'Hidden'}
                                        </button>
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="secondary"
                                          disabled={busyId === u.id}
                                          onClick={() => saveUnit(u)}
                                        >
                                          {busyId === u.id ? 'Saving…' : 'Update'}
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* All Buyer Designs */}
                  <div className="admin-content-card">
                    <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <h3>All Buyer Designs</h3>
                        <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
                          Review saved configurations across all buyers and confirm ready orders.
                        </p>
                      </div>
                      <span className="admin-total">{filteredDesigns.length} shown</span>
                    </div>

                    <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
                      <div className="admin-category-filters">
                        {(['ALL', 'DRAFT', 'CONFIRMED'] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            className={designFilter === s ? 'active' : ''}
                            onClick={() => setDesignFilter(s)}
                          >
                            {s === 'ALL' ? `All (${designs.length})` : s}
                          </button>
                        ))}
                      </div>
                      <div className="admin-search compact">
                        <input
                          placeholder="Search buyer, unit, design…"
                          value={designSearch}
                          onChange={(e) => setDesignSearch(e.target.value)}
                          style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
                        />
                      </div>
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Design</th>
                            <th>Buyer</th>
                            <th>Unit</th>
                            <th>Final price</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredDesigns.map((d) => {
                            const finalPaise = (
                              BigInt(d.basePriceSnapshotPaise ?? 0) + BigInt(d.totalUpgradePaise ?? 0)
                            ).toString();
                            return (
                              <tr key={d.id}>
                                <td>
                                  <strong>{d.name}</strong>
                                  <div className="muted" style={{ fontSize: 11 }}>{formatDate(d.updatedAt)}</div>
                                </td>
                                <td>
                                  <strong>{d.user.name}</strong>
                                  <div className="muted" style={{ fontSize: 11 }}>{d.user.email}</div>
                                </td>
                                <td>
                                  {d.unit.configuration} · {d.unit.name}
                                </td>
                                <td>
                                  <strong>{moneyFromPaise(finalPaise)}</strong>
                                </td>
                                <td>
                                  <span className={`role-badge ${d.status === 'CONFIRMED' ? 'buyer' : ''}`}>{d.status}</span>
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <Link to={`/designs/${d.id}`} className="secondary" style={{ textDecoration: 'none', padding: '6px 9px' }}>
                                      View
                                    </Link>
                                    {d.status !== 'CONFIRMED' && (
                                      <button
                                        type="button"
                                        className="primary"
                                        style={{ padding: '6px 10px' }}
                                        disabled={busyId === d.id}
                                        onClick={() => confirmDesign(d)}
                                      >
                                        {busyId === d.id ? 'Confirming…' : 'Confirm'}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredDesigns.length === 0 && (
                            <tr>
                              <td colSpan={6} className="admin-no-results">
                                No designs match your filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* ==================== ANALYTICS & LOGS TAB ==================== */}
              {tab === 'analytics' && (
                <section className="admin-panel" style={{ display: 'grid', gap: 18 }}>
                  <div className="admin-panel-heading">
                    <div>
                      <h2>Analytics &amp; Audit Logs</h2>
                      <p className="muted">Upgrade averages, popular buyer finishes, and complete admin/system change history.</p>
                    </div>
                    <span className="admin-total">{auditLogs.length} audit entries</span>
                  </div>

                  {analytics && (
                    <>
                      <div className="analytics-summary">
                        <div className="admin-metric-card">
                          <div className="admin-analytics-icon">
                            <Layers size={18} />
                          </div>
                          <span className="muted">Total saved designs ({analytics.confirmedCount ?? 0} confirmed)</span>
                          <strong>{analytics.designs}</strong>
                        </div>
                        <div className="admin-metric-card">
                          <div className="admin-analytics-icon">
                            <Sparkles size={18} />
                          </div>
                          <span className="muted">Average finish upgrade per design</span>
                          <strong>{moneyFromPaise(analytics.averageUpgradePaise)}</strong>
                        </div>
                      </div>

                      <div className="admin-content-card popular-finishes">
                        <div className="admin-card-heading">
                          <h3>Most Selected Finishes</h3>
                          <span className="muted">Top {analytics.mostSelected.length} across saved designs</span>
                        </div>
                        {analytics.mostSelected.length === 0 ? (
                          <p className="muted admin-empty-copy">No finish selections recorded yet.</p>
                        ) : (
                          analytics.mostSelected.map((item, idx) => (
                            <div key={item.id ?? item.finishId ?? idx} className="popular-finish-row">
                              <span className="popular-rank">#{idx + 1}</span>
                              <span className="popular-finish-name">
                                <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  {item.colorHex && (
                                    <span
                                      className="finish-swatch"
                                      style={{ width: 12, height: 12, borderRadius: 3, background: normalizeHex(item.colorHex) }}
                                    />
                                  )}
                                  {item.name ?? 'Finish'}
                                </strong>
                                <small>{CATEGORY_LABEL[item.category ?? ''] ?? item.category ?? ''}</small>
                              </span>
                              <span className="popular-bar">
                                <i style={{ width: `${Math.round((item.count / maxSelectedCount) * 100)}%` }} />
                              </span>
                              <span className="popular-count">{item.count}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}

                  <div className="admin-content-card">
                    <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <h3>Audit Log History</h3>
                        <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
                          Latest 100 security, catalogue, pricing, and role events.
                        </p>
                      </div>
                      <div className="admin-search compact">
                        <input
                          placeholder="Filter action, actor, entity…"
                          value={auditSearch}
                          onChange={(e) => setAuditSearch(e.target.value)}
                          style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
                        />
                      </div>
                    </div>

                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Action</th>
                            <th>Actor</th>
                            <th>Entity</th>
                            <th>Details</th>
                            <th>When</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAuditLogs.map((l) => (
                            <tr key={l.id}>
                              <td>
                                <strong>{l.action.replaceAll('_', ' ')}</strong>
                              </td>
                              <td>
                                {l.actor ? (
                                  <>
                                    <strong>{l.actor.name}</strong>
                                    <div className="muted" style={{ fontSize: 11 }}>{l.actor.email}</div>
                                  </>
                                ) : (
                                  <span className="muted">System</span>
                                )}
                              </td>
                              <td>{l.entity}</td>
                              <td className="muted" style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {l.metadata ? JSON.stringify(l.metadata) : l.entityId ?? '—'}
                              </td>
                              <td className="admin-date">{formatDate(l.createdAt)}</td>
                            </tr>
                          ))}
                          {filteredAuditLogs.length === 0 && (
                            <tr>
                              <td colSpan={5} className="admin-no-results">
                                No matching audit entries.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
