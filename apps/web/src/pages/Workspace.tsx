import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Layers3,
  Palette,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import AccountHeader, { useCurrentUser } from '../components/AccountHeader';
import { api } from '../lib/api';
import { normalizeHex, resolveColorInput } from '../lib/colorResolver';

type AdminTab = 'overview' | 'users' | 'finishes' | 'analytics';
type UserRole = 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
};

const money = (paise: string | number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

const roleLabel: Record<UserRole, string> = {
  BUYER: 'Buyer',
  SALES_EXECUTIVE: 'Sales',
  ADMIN: 'Admin',
};

const categoryLabel: Record<string, string> = {
  FLOOR: 'Flooring',
  WALL: 'Wall paint',
  CABINET: 'Cabinet',
  COUNTERTOP: 'Countertop',
  BACKSPLASH: 'Backsplash',
};

export function AdminWorkspace() {
  const [data, setData] = useState<any>(null);
  const [finishes, setFinishes] = useState<any[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [finishSearch, setFinishSearch] = useState('');
  const [finishCategory, setFinishCategory] = useState('ALL');
  const [savingUserId, setSavingUserId] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('FLOOR');
  const [newColor, setNewColor] = useState('#c9bda8');
  const [newPrice, setNewPrice] = useState('0');
  const [newType, setNewType] = useState<'PER_SQFT' | 'FIXED'>('PER_SQFT');
  const [addingFinish, setAddingFinish] = useState(false);
  const [currentAction, setCurrentAction] = useState('');
  const { data: currentUser } = useCurrentUser();

  async function loadAdminData() {
    setLoading(true);
    setError('');
    try {
      const [dashboardResponse, finishesResponse, usersResponse, analyticsResponse] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/finishes'),
        api.get('/admin/users'),
        api.get('/admin/analytics'),
      ]);
      setData(dashboardResponse.data);
      setFinishes(finishesResponse.data.finishes);
      setUsers(usersResponse.data.users);
      setAnalytics(analyticsResponse.data);
    } catch {
      setError('Admin access is required. Sign in with the local admin demo account.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAdminData();
  }, []);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return users.filter((user) => !query || `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query));
  }, [users, userSearch]);

  const finishCategories = useMemo(() => [...new Set(finishes.map((finish) => finish.category))], [finishes]);
  const filteredFinishes = useMemo(() => {
    const query = finishSearch.trim().toLowerCase();
    return finishes.filter((finish) => {
      const matchesCategory = finishCategory === 'ALL' || finish.category === finishCategory;
      const matchesSearch = !query || `${finish.name} ${finish.category}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [finishCategory, finishSearch, finishes]);

  async function addFinish(event: FormEvent) {
    event.preventDefault();
    setAddingFinish(true);
    const resolved = resolveColorInput(newColor);
    const hexToSave = resolved?.hex ?? normalizeHex(newColor);
    try {
      const response = await api.post('/admin/finishes', {
        name: newName,
        category: newCategory,
        colorHex: hexToSave,
        pricePaise: Math.round(Number(newPrice) * 100),
        pricingType: newType,
        active: true,
      });
      setFinishes((list) => [...list, response.data.finish]);
      setNewName('');
      setCurrentAction('Finish added to the catalogue.');
      setError('');
    } catch {
      setError('Could not add finish. Check the values and try again.');
    } finally {
      setAddingFinish(false);
    }
  }

  async function toggleFinish(finish: any) {
    setCurrentAction('');
    try {
      const response = await api.patch(`/admin/finishes/${finish.id}`, { active: !finish.active });
      setFinishes((list) => list.map((item) => (item.id === finish.id ? response.data.finish : item)));
      setError('');
    } catch {
      setError('Could not update this finish.');
    }
  }

  async function updateRole(user: AdminUser, role: UserRole) {
    setSavingUserId(user.id);
    setError('');
    try {
      const response = await api.patch(`/admin/users/${user.id}/role`, { role });
      setUsers((list) => list.map((item) => (item.id === user.id ? { ...item, ...response.data.user } : item)));
      setCurrentAction(`${user.name} is now a ${roleLabel[role].toLowerCase()}.`);
    } catch {
      setError('Could not update this user role. You cannot remove your own admin access.');
    } finally {
      setSavingUserId('');
    }
  }

  const metrics = data?.metrics ?? {};
  const metricCards = [
    { key: 'projects', label: 'Projects', icon: Building2, accent: 'plum' },
    { key: 'units', label: 'Available units', icon: Layers3, accent: 'sand' },
    { key: 'buyers', label: 'Buyers', icon: UsersRound, accent: 'green' },
    { key: 'designs', label: 'Saved designs', icon: Palette, accent: 'blue' },
    { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2, accent: 'rose' },
  ];

  return (
    <WorkspaceShell title="Admin workspace">
      <div className="admin-workspace">
        <section className="admin-welcome">
          <div className="admin-welcome-copy">
            <span className="admin-welcome-mark"><ShieldCheck size={17} /> ADMIN CONSOLE</span>
            <h2>Good work starts with a clear view.</h2>
            <p>Manage your community, design catalogue, and platform activity from one place.</p>
          </div>
          <button type="button" className="admin-refresh" onClick={() => void loadAdminData()} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            {loading ? 'Refreshing' : 'Refresh data'}
          </button>
        </section>

        <nav className="admin-tabs" aria-label="Admin sections">
          {([
            ['overview', 'Overview', Activity],
            ['users', 'Users', UsersRound],
            ['finishes', 'Finish catalogue', Palette],
            ['analytics', 'Analytics', Layers3],
          ] as const).map(([id, label, Icon]) => (
            <button
              type="button"
              key={id}
              className={`admin-tab ${tab === id ? 'active' : ''}`}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
              {id === 'users' && <span className="admin-tab-count">{users.length}</span>}
            </button>
          ))}
        </nav>

        {error && <div className="dashboard-message error admin-alert" role="alert">{error}</div>}
        {currentAction && !error && <div className="dashboard-message admin-success" role="status">{currentAction}</div>}
        {loading && !data && <div className="dashboard-message">Loading your admin workspace…</div>}

        {data && tab === 'overview' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><div className="eyebrow">At a glance</div><h2>Platform overview</h2></div>
              <span className="admin-updated"><span /> Live data</span>
            </div>
            <div className="admin-metrics">
              {metricCards.map(({ key, label, icon: Icon, accent }) => (
                <article className="admin-metric-card" key={key}>
                  <span className={`admin-metric-icon ${accent}`}><Icon size={18} /></span>
                  <span className="muted">{label}</span>
                  <strong>{metrics[key] ?? 0}</strong>
                </article>
              ))}
            </div>
            <div className="admin-overview-grid">
              <article className="admin-content-card">
                <div className="admin-card-heading">
                  <div><div className="eyebrow">Latest activity</div><h3>Recent changes</h3></div>
                  <Activity size={18} aria-hidden="true" />
                </div>
                {data?.recent?.length ? (
                  <ul className="admin-activity-list">
                    {data.recent.map((item: any) => (
                      <li key={item.id}>
                        <span className="activity-dot" />
                        <span><strong>{String(item.action).replace(/_/g, ' ').toLowerCase()}</strong><small>{item.entity ?? 'Platform'} · {new Date(item.createdAt).toLocaleString()}</small></span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="muted admin-empty-copy">Activity will appear here as your team works.</p>}
              </article>
              <article className="admin-content-card admin-quick-actions">
                <div className="eyebrow">Quick actions</div>
                <h3>Keep things moving</h3>
                <button type="button" onClick={() => setTab('users')}><UsersRound size={17} /> Manage user access <ArrowUpRight size={15} /></button>
                <button type="button" onClick={() => setTab('finishes')}><Plus size={17} /> Add a new finish <ArrowUpRight size={15} /></button>
                <button type="button" onClick={() => setTab('analytics')}><Activity size={17} /> View design trends <ArrowUpRight size={15} /></button>
              </article>
            </div>
          </section>
        )}

        {data && tab === 'users' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><div className="eyebrow">Community</div><h2>People & access</h2><p className="muted">Search accounts and update their workspace role.</p></div>
              <span className="admin-total">{users.length} accounts</span>
            </div>
            <label className="admin-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search users</span>
              <input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search by name, email, or role" />
            </label>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Account</th><th>Role</th><th>Joined</th><th>Access</th></tr></thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td><div className="admin-user-cell"><span className="admin-avatar">{user.name?.slice(0, 1).toUpperCase() ?? '?'}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div></td>
                      <td><span className={`role-badge ${user.role.toLowerCase()}`}>{roleLabel[user.role]}</span></td>
                      <td className="admin-date">{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td>
                        <select
                          className="admin-role-select"
                          aria-label={`Change role for ${user.name}`}
                          value={user.role}
                          disabled={savingUserId === user.id || user.id === currentUser?.id}
                          onChange={(event) => void updateRole(user, event.target.value as UserRole)}
                        >
                          <option value="BUYER">Buyer</option>
                          <option value="SALES_EXECUTIVE">Sales</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredUsers.length && <div className="admin-no-results">No accounts match your search.</div>}
            </div>
          </section>
        )}

        {data && tab === 'finishes' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><div className="eyebrow">Design system</div><h2>Finish catalogue</h2><p className="muted">Curate the colours and materials buyers can apply to their homes.</p></div>
              <span className="admin-total">{finishes.filter((finish) => finish.active).length} active finishes</span>
            </div>
            <form className="admin-add-finish" onSubmit={(event) => void addFinish(event)}>
              <div className="admin-form-heading"><span className="admin-add-icon"><Plus size={17} /></span><span><strong>Add a finish</strong><small>New finishes are available to matching surfaces.</small></span></div>
              <div className="finish-form-grid">
                <input aria-label="Finish name" placeholder="Colour or finish name" value={newName} onChange={(event) => setNewName(event.target.value)} minLength={2} maxLength={80} required />
                <select aria-label="Finish category" value={newCategory} onChange={(event) => setNewCategory(event.target.value)}>
                  <option value="FLOOR">Flooring</option><option value="WALL">Wall paint</option><option value="CABINET">Cabinet</option><option value="COUNTERTOP">Countertop</option><option value="BACKSPLASH">Backsplash</option>
                </select>
                <input aria-label="Finish colour" type="color" value={/^#[0-9a-fA-F]{6}$/.test(newColor) ? newColor : '#c9bda8'} onChange={(event) => setNewColor(event.target.value)} />
                <input aria-label="Price in rupees" type="number" min="0" step="0.01" placeholder="Price (INR)" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} required />
                <select aria-label="Pricing type" value={newType} onChange={(event) => setNewType(event.target.value as 'PER_SQFT' | 'FIXED')}>
                  <option value="PER_SQFT">Per sq. ft.</option><option value="FIXED">Fixed price</option>
                </select>
                <button className="primary" disabled={addingFinish}><Plus size={15} />{addingFinish ? 'Adding…' : 'Add finish'}</button>
              </div>
            </form>

            <div className="admin-catalog-toolbar">
              <div className="admin-category-filters" aria-label="Filter finish category">
                <button type="button" className={finishCategory === 'ALL' ? 'active' : ''} onClick={() => setFinishCategory('ALL')}>All</button>
                {finishCategories.map((category) => <button type="button" className={finishCategory === category ? 'active' : ''} key={category} onClick={() => setFinishCategory(category)}>{categoryLabel[category] ?? category}</button>)}
              </div>
              <label className="admin-search compact">
                <Search size={15} aria-hidden="true" /><span className="sr-only">Search finishes</span>
                <input value={finishSearch} onChange={(event) => setFinishSearch(event.target.value)} placeholder="Search finishes" />
              </label>
            </div>
            <div className="admin-finish-grid">
              {filteredFinishes.map((finish) => (
                <article className={`admin-finish-card ${!finish.active ? 'disabled' : ''}`} key={finish.id}>
                  <span className="admin-finish-swatch" style={{ background: normalizeHex(finish.colorHex) }} />
                  <div className="admin-finish-info"><span className="admin-finish-category">{categoryLabel[finish.category] ?? finish.category}</span><strong>{finish.name}</strong><small>{normalizeHex(finish.colorHex)} · {money(finish.pricePaise)}{finish.pricingType === 'PER_SQFT' ? ' / sq. ft.' : ' fixed'}</small></div>
                  <button type="button" className={`finish-status-toggle ${finish.active ? 'is-active' : ''}`} onClick={() => void toggleFinish(finish)} aria-label={`${finish.active ? 'Disable' : 'Enable'} ${finish.name}`}>
                    <span />{finish.active ? 'Active' : 'Disabled'}
                  </button>
                </article>
              ))}
              {!filteredFinishes.length && <div className="admin-no-results">No finishes match this search.</div>}
            </div>
          </section>
        )}

        {data && tab === 'analytics' && (
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><div className="eyebrow">Design insights</div><h2>What buyers are choosing</h2><p className="muted">A snapshot of saved designs and the most popular finishes.</p></div>
              <span className="admin-analytics-icon"><Activity size={19} /></span>
            </div>
            <div className="analytics-summary">
              <article className="admin-metric-card"><span className="admin-metric-icon blue"><Layers3 size={18} /></span><span className="muted">Total designs</span><strong>{analytics?.designs ?? 0}</strong></article>
              <article className="admin-metric-card"><span className="admin-metric-icon sand"><Palette size={18} /></span><span className="muted">Average upgrade value</span><strong>{money(analytics?.averageUpgradePaise ?? 0)}</strong></article>
            </div>
            <article className="admin-content-card popular-finishes">
              <div className="admin-card-heading"><div><div className="eyebrow">Most selected</div><h3>Popular finishes</h3></div><span className="muted">Selection count</span></div>
              {analytics?.mostSelected?.length ? analytics.mostSelected.map((finish: any, index: number) => (
                <div className="popular-finish-row" key={finish.id ?? index}>
                  <span className="popular-rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="popular-finish-name"><strong>{finish.name ?? 'Unlisted finish'}</strong><small>{categoryLabel[finish.category] ?? finish.category}</small></span>
                  <span className="popular-bar"><i style={{ width: `${Math.max(8, (finish.count / analytics.mostSelected[0].count) * 100)}%` }} /></span>
                  <strong className="popular-count">{finish.count}</strong>
                </div>
              )) : <p className="muted admin-empty-copy">Finish selection trends will appear once buyers save designs.</p>}
            </article>
          </section>
        )}
      </div>
    </WorkspaceShell>
  );
}

export function SalesWorkspace() {
  const [buyers, setBuyers] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/sales/buyers')
      .then((response) => setBuyers(response.data.buyers))
      .catch(() => setError('Sales access is required. Sign in with the local sales demo account.'));
  }, []);

  async function confirm(id: string) {
    try {
      await api.post(`/designs/${id}/confirm`);
      setBuyers((list) => list.map((buyer) => ({
        ...buyer,
        designs: buyer.designs.map((design: any) => (design.id === id ? { ...design, status: 'CONFIRMED' } : design)),
      })));
    } catch {
      setError('Could not confirm this design. Check buyer assignment and permissions.');
    }
  }

  return (
    <WorkspaceShell title="Sales dashboard">
      {error && <p className="dashboard-message error" role="alert">{error}</p>}
      <div className="feature">
        {buyers.map((buyer) => (
          <section key={buyer.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee' }}>
            <strong>{buyer.name}</strong>
            <div className="muted" style={{ fontSize: 12 }}>{buyer.email}</div>
            {buyer.designs.map((design: any) => {
              const finalPaise = (BigInt(design.basePriceSnapshotPaise ?? 0) + BigInt(design.totalUpgradePaise ?? 0)).toString();
              return (
                <div key={design.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '10px 0' }}>
                  <span>{design.name} · Final Price: {money(finalPaise)} · {design.status}</span>
                  {design.status !== 'CONFIRMED' && <button className="primary" onClick={() => void confirm(design.id)}>Confirm</button>}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </WorkspaceShell>
  );
}

function WorkspaceShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>Studio</Link>
      </AccountHeader>
      <main className="page workspace-page">
        <div className="eyebrow">HomeStudio 3D</div>
        <h1 className="workspace-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}
