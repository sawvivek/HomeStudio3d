import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

const finalOf = (d: any) => (BigInt(d.basePriceSnapshotPaise ?? 0) + BigInt(d.totalUpgradePaise ?? 0)).toString();

export default function BuyerDashboard() {
  const [designs, setDesigns] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/designs')
      .then((r) => setDesigns(r.data.designs))
      .catch(() => setError('Please sign in again to load your dashboard.'));
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/projects" className="secondary" style={{ textDecoration: 'none' }}>
            Explore projects
          </Link>
          <button
            className="secondary"
            onClick={() => {
              localStorage.removeItem('hs_token');
              window.location.href = '/login';
            }}
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="page">
        <div className="eyebrow">Buyer dashboard</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>Welcome to your home studio</h1>
        <p className="muted">Continue exploring your apartment and manage your saved finish selections.</p>
        <div className="grid-cards" style={{ marginTop: 24 }}>
          <div className="feature">
            <div className="muted">Saved designs</div>
            <h2>{designs.length}</h2>
          </div>
          <div className="feature">
            <div className="muted">Confirmed designs</div>
            <h2>{designs.filter((d) => d.status === 'CONFIRMED').length}</h2>
          </div>
          <div className="feature">
            <div className="muted">Latest final price</div>
            <h2>{designs[0] ? money(finalOf(designs[0])) : '—'}</h2>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
          <Link to="/studio" className="primary" style={{ textDecoration: 'none' }}>
            Open 3D apartment studio
          </Link>
          <Link to="/designs" className="secondary" style={{ textDecoration: 'none' }}>
            View all designs
          </Link>
        </div>
        {error && <p style={{ color: '#a33' }}>{error}</p>}
        <h2 style={{ marginTop: 38 }}>Recent designs</h2>
        <div className="grid-cards">
          {designs.slice(0, 3).map((d) => (
            <article className="project-card" key={d.id}>
              <div className="eyebrow">{d.status}</div>
              <h3>{d.name}</h3>
              <p className="muted">
                {d.unit?.project?.name} · {d.unit?.name}
              </p>
              <strong>{money(finalOf(d))}</strong>
              <div>
                <Link to={`/designs/${d.id}`} className="secondary" style={{ display: 'inline-block', textDecoration: 'none', marginTop: 12 }}>
                  Open design
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
