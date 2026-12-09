import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Activity, Building2, Palette, RefreshCw, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import AccountHeader, { useCurrentUser } from '../components/AccountHeader';
import AdminAnalyticsTab from '../components/admin/AdminAnalyticsTab';
import AdminFinishesTab, { type FinishPayload } from '../components/admin/AdminFinishesTab';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminProjectsTab from '../components/admin/AdminProjectsTab';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import {
  ROLE_DISPLAY,
  type AdminDesign,
  type AdminFinish,
  type AdminMetrics,
  type AdminProject,
  type AdminTab,
  type AdminUnit,
  type AdminUser,
  type AnalyticsData,
  type AuditLogItem,
  type Role,
  type SalesAssignmentItem,
} from '../components/admin/adminTypes';
import { api } from '../lib/api';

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
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addingFinish, setAddingFinish] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [finishes, setFinishes] = useState<AdminFinish[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [assignments, setAssignments] = useState<SalesAssignmentItem[]>([]);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [designs, setDesigns] = useState<AdminDesign[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [unitDraftPrices, setUnitDraftPrices] = useState<Record<string, string>>({});
  const [unitDraftAreas, setUnitDraftAreas] = useState<Record<string, string>>({});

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
      setUsers(usrRes.data.users ?? []);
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

  async function addFinish(payload: FinishPayload) {
    setAddingFinish(true);
    try {
      const r = await api.post('/admin/finishes', { ...payload, active: true });
      setFinishes((prev) => [r.data.finish, ...prev]);
      flashSuccess(`Added finish "${r.data.finish.name}" (${payload.colorHex}).`);
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Could not add finish. Check name, hex colour, and price.'));
      return false;
    } finally {
      setAddingFinish(false);
    }
  }

  async function saveFinishEdit(id: string, payload: FinishPayload) {
    setBusyId(id);
    try {
      const r = await api.patch(`/admin/finishes/${id}`, payload);
      setFinishes((prev) => prev.map((x) => (x.id === id ? r.data.finish : x)));
      flashSuccess(`Updated finish "${r.data.finish.name}".`);
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Could not update finish.'));
      return false;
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

  async function assignBuyer(salesId: string, buyerId: string) {
    setAssigning(true);
    try {
      const r = await api.post('/admin/sales-assignments', { salesId, buyerId });
      setAssignments((prev) => [r.data.assignment, ...prev.filter((a) => a.id !== r.data.assignment.id)]);
      flashSuccess(`Assigned ${r.data.assignment.buyer.name} to ${r.data.assignment.sales.name}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not create assignment.'));
    } finally {
      setAssigning(false);
    }
  }

  async function unassignBuyer(id: string) {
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

  async function createProject(data: { name: string; slug: string; location: string; description: string }) {
    setBusyId('new-project');
    try {
      const r = await api.post('/admin/projects', { ...data, published: false });
      setProjects((prev) => [...prev, r.data.project]);
      flashSuccess(`Created project "${r.data.project.name}".`);
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Could not create project.'));
      return false;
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

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
          Open 3D studio
        </Link>
      </AccountHeader>

      <main className="page workspace-page">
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
              onClick={() => void loadAll(true)}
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
            <div
              className="feature admin-success"
              role="status"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
            >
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
              {tab === 'overview' && metrics && (
                <AdminOverviewTab metrics={metrics} recentLogs={recentLogs} onSelectTab={setTab} />
              )}
              {tab === 'finishes' && (
                <AdminFinishesTab
                  finishes={finishes}
                  busyId={busyId}
                  addingFinish={addingFinish}
                  onAdd={addFinish}
                  onSaveEdit={saveFinishEdit}
                  onToggle={toggleFinish}
                  onArchive={archiveFinish}
                />
              )}
              {tab === 'users' && (
                <AdminUsersTab
                  users={users}
                  assignments={assignments}
                  currentUserId={currentUser?.id}
                  busyId={busyId}
                  assigning={assigning}
                  onChangeRole={changeUserRole}
                  onAssign={assignBuyer}
                  onUnassign={unassignBuyer}
                />
              )}
              {tab === 'projects' && (
                <AdminProjectsTab
                  projects={projects}
                  designs={designs}
                  busyId={busyId}
                  unitDraftPrices={unitDraftPrices}
                  unitDraftAreas={unitDraftAreas}
                  onPriceDraftChange={(id, value) => setUnitDraftPrices((m) => ({ ...m, [id]: value }))}
                  onAreaDraftChange={(id, value) => setUnitDraftAreas((m) => ({ ...m, [id]: value }))}
                  onCreateProject={createProject}
                  onToggleProjectPublished={toggleProjectPublished}
                  onSaveUnit={saveUnit}
                  onConfirmDesign={confirmDesign}
                />
              )}
              {tab === 'analytics' && <AdminAnalyticsTab analytics={analytics} auditLogs={auditLogs} />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
