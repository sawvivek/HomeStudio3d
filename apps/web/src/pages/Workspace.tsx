import { useEffect, useState, type ReactNode } from 'react';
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

  useEffect(() => {
    api
      .get('/sales/buyers')
      .then((response) => setBuyers(response.data.buyers))
      .catch(() => setError('Sales access is required. Sign in with the local sales demo account.'));
  }, []);

  async function confirm(id: string) {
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
    }
  }

  return (
    <WorkspaceShell title="Sales dashboard">
      {error && (
        <p className="dashboard-message error" role="alert">
          {error}
        </p>
      )}
      <div className="feature">
        {buyers.length === 0 && !error && (
          <p className="muted">No buyers assigned yet. An Admin can assign buyers from the Admin Console.</p>
        )}
        {buyers.map((buyer) => (
          <section key={buyer.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee' }}>
            <strong>{buyer.name}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {buyer.email}
            </div>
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
                    {design.name} · Final Price: {money(finalPaise)} · {design.status}
                  </span>
                  {design.status !== 'CONFIRMED' && (
                    <button className="primary" onClick={() => void confirm(design.id)}>
                      Confirm
                    </button>
                  )}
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
