import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

const finalOf = (d: any) => (BigInt(d.basePriceSnapshotPaise ?? 0) + BigInt(d.totalUpgradePaise ?? 0)).toString();

export default function MyDesigns() {
  const [designs, setDesigns] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/designs')
      .then((r) => setDesigns(r.data.designs))
      .catch(() => setError('Sign in to view your saved designs.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <Link to="/studio" className="pill" style={{ textDecoration: 'none' }}>
          Back to studio
        </Link>
      </header>
      <main className="page">
        <div className="eyebrow">Your saved work</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>My Designs</h1>
        <p className="muted">Saved apartment finishes and final prices.</p>
        {loading && <p>Loading designs…</p>}
        {error && <p style={{ color: '#a33' }}>{error}</p>}
        {!loading && !error && !designs.length && (
          <div className="feature">
            <h3>No saved designs yet</h3>
            <p className="muted">Open the 3D studio, choose your colours and save your first design.</p>
            <Link to="/studio" className="primary" style={{ display: 'inline-block', textDecoration: 'none', marginTop: 12 }}>
              Open 3D studio
            </Link>
          </div>
        )}
        <div className="grid-cards">
          {designs.map((d) => (
            <article className="project-card" key={d.id}>
              <div className="eyebrow">{d.status}</div>
              <h3>{d.name}</h3>
              <p className="muted">
                {d.unit?.project?.name} · {d.unit?.name}
              </p>
              <strong>{money(finalOf(d))}</strong>
              <p className="muted" style={{ fontSize: 11 }}>
                Final Price · taxes excluded
              </p>
              <Link to={`/designs/${d.id}`} className="secondary" style={{ display: 'inline-block', textDecoration: 'none', marginTop: 10 }}>
                View details
              </Link>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
