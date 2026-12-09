import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import AccountHeader from '../components/AccountHeader';
import { api } from '../lib/api';

export { default as AdminWorkspace } from './AdminDashboard';

const money = (paise: string | number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export function SalesWorkspace() {
  const [buyers, setBuyers] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'CONFIRMED'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/sales/buyers')
      .then((response) => setBuyers(response.data.buyers))
      .catch(() => setError('Sales access is required. Sign in with a Seller account.'))
      .finally(() => setLoading(false));
  }, []);

  async function confirm(id: string) {
    setBusyId(id);
    setError('');
    try {
      await api.post(`/designs/${id}/confirm`);
      setBuyers((list) =>
        list.map((buyer) => ({
          ...buyer,
          designs: buyer.designs.map((design: any) =>
            design.id === id ? { ...design, status: 'CONFIRMED' } : design
          ),
        }))
      );
    } catch {
      setError('Could not confirm this design. Check buyer assignment and permissions.');
    } finally {
      setBusyId(null);
    }
  }

  const visibleBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers
      .map((buyer) => {
        const buyerMatches =
          !q || buyer.name.toLowerCase().includes(q) || buyer.email.toLowerCase().includes(q);
        const filteredDesigns = (buyer.designs ?? []).filter((design: any) => {
          const matchesStatus = statusFilter === 'ALL' || design.status === statusFilter;
          const matchesQuery = buyerMatches || design.name.toLowerCase().includes(q);
          return matchesStatus && matchesQuery;
        });
        return { ...buyer, designs: filteredDesigns };
      })
      .filter((buyer) => buyer.designs.length > 0 || (statusFilter === 'ALL' && !q));
  }, [buyers, search, statusFilter]);

  return (
    <WorkspaceShell title="Seller workspace">
      {error && (
        <p className="dashboard-message error" role="alert">
          {error}
        </p>
      )}
      <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap', marginTop: 18 }}>
        <div className="admin-category-filters">
          {(['ALL', 'DRAFT', 'CONFIRMED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={statusFilter === status ? 'active' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'ALL' ? 'All designs' : status}
            </button>
          ))}
        </div>
        <div className="admin-search compact">
          <input
            placeholder="Search buyer or design…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
          />
        </div>
      </div>

      <div className="feature">
        {loading && <p className="muted">Loading assigned buyers…</p>}
        {!loading && visibleBuyers.length === 0 && !error && (
          <p className="muted">
            {buyers.length === 0
              ? 'No buyers assigned yet. An Admin can assign buyers from the Admin Console.'
              : 'No buyer designs match this filter.'}
          </p>
        )}
        {visibleBuyers.map((buyer) => (
          <section key={buyer.id} style={{ padding: '14px 0', borderBottom: '1px solid #eee' }}>
            <strong>{buyer.name}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {buyer.email}
            </div>
            {buyer.designs.length === 0 && (
              <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                No saved designs from this buyer yet.
              </p>
            )}
            {buyer.designs.map((design: any) => {
              const finalPaise = (
                BigInt(design.basePriceSnapshotPaise ?? 0) + BigInt(design.totalUpgradePaise ?? 0)
              ).toString();
              return (
                <div
                  key={design.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '10px 0',
                  }}
                >
                  <span>
                    <strong>{design.name}</strong> · Final Price: {money(finalPaise)}{' '}
                    <span className={`role-badge ${design.status === 'CONFIRMED' ? 'buyer' : ''}`}>
                      {design.status}
                    </span>
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link
                      to={`/designs/${design.id}`}
                      className="secondary"
                      style={{ textDecoration: 'none', padding: '6px 10px' }}
                    >
                      View finishes
                    </Link>
                    {design.status !== 'CONFIRMED' && (
                      <button
                        className="primary"
                        disabled={busyId === design.id}
                        onClick={() => void confirm(design.id)}
                      >
                        {busyId === design.id ? 'Confirming…' : 'Confirm'}
                      </button>
                    )}
                  </div>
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
        <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
          Studio
        </Link>
      </AccountHeader>
      <main className="page workspace-page">
        <div className="eyebrow">HomeStudio 3D</div>
        <h1 className="workspace-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}
