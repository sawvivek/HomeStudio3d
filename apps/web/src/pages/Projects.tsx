import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export default function Projects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/projects')
      .then((r) => setProjects(r.data.projects))
      .catch(() =>
        setError('Projects could not be loaded. Start the API and database, or open the sample studio directly.')
      );
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <Link to="/studio" className="pill" style={{ textDecoration: 'none' }}>
          Open 3D studio
        </Link>
      </header>
      <main className="page">
        <div className="eyebrow">Find your next home</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500, fontSize: 42 }}>Explore properties</h1>
        <p className="muted">Choose a 1 BHK, 2 BHK or 3 BHK apartment and personalize it in 3D.</p>
        {error && <p style={{ color: '#a54' }}>{error}</p>}
        <div className="grid-cards">
          {projects.map((p) =>
            p.units.map((u: any) => (
              <article className="project-card" key={u.id}>
                <div style={{ height: 110, background: 'linear-gradient(135deg,#252834,#4e5466)', borderRadius: 6, marginBottom: 16, display: 'flex', alignItems: 'flex-end', padding: 14, color: '#fff' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>{u.configuration}</span>
                </div>
                <div className="eyebrow">{p.name}</div>
                <h3 style={{ margin: '6px 0 4px' }}>
                  {u.configuration} · {u.name}
                </h3>
                <p className="muted" style={{ fontSize: 12, margin: '0 0 10px' }}>
                  {p.location} · {u.areaSqFt} sq. ft.
                </p>
                <strong style={{ display: 'block', marginBottom: 12 }}>
                  Final Price: {money(u.basePricePaise)}
                </strong>
                <Link to={`/studio?unitId=${u.id}`} className="primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
                  Customize {u.configuration}
                </Link>
              </article>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
