import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { normalizeHex, resolveColorInput } from '../lib/colorResolver';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export function AdminWorkspace() {
  const [data, setData] = useState<any>(null);
  const [finishes, setFinishes] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('FLOOR');
  const [newColor, setNewColor] = useState('#c9bda8');
  const [newPrice, setNewPrice] = useState('0');
  const [newType, setNewType] = useState<'PER_SQFT' | 'FIXED'>('PER_SQFT');

  useEffect(() => {
    Promise.all([api.get('/admin/dashboard'), api.get('/admin/finishes')])
      .then(([a, b]) => {
        setData(a.data);
        setFinishes(b.data.finishes);
      })
      .catch(() => setError('Admin access is required. Sign in with the local admin demo account.'));
  }, []);

  async function addFinish(e: FormEvent) {
    e.preventDefault();
    const resolved = resolveColorInput(newColor);
    const hexToSave = resolved?.hex ?? normalizeHex(newColor);
    try {
      const r = await api.post('/admin/finishes', {
        name: newName,
        category: newCategory,
        colorHex: hexToSave,
        pricePaise: Math.round(Number(newPrice) * 100),
        pricingType: newType,
        active: true,
      });
      setFinishes((list) => [...list, r.data.finish]);
      setNewName('');
      setError('');
    } catch {
      setError('Could not add finish. Check the values and try again.');
    }
  }

  async function toggle(f: any) {
    try {
      await api.patch(`/admin/finishes/${f.id}`, { active: !f.active });
      setFinishes((list) => list.map((x) => (x.id === f.id ? { ...x, active: !x.active } : x)));
    } catch {
      setError('Could not update this finish.');
    }
  }

  return (
    <WorkspaceShell title="Admin workspace">
      {error && <p style={{ color: '#a33' }}>{error}</p>}
      {data && (
        <>
          <div className="grid-cards">
            {Object.entries(data.metrics).map(([k, v]) => (
              <div className="feature" key={k}>
                <div className="muted" style={{ textTransform: 'capitalize' }}>
                  {k}
                </div>
                <h2>{String(v)}</h2>
              </div>
            ))}
          </div>
          <h2 style={{ marginTop: 34 }}>Finish catalogue</h2>
          <form className="feature finish-form" onSubmit={addFinish}>
            <h3>Add a colour / finish</h3>
            <div className="finish-form-grid">
              <input placeholder="Colour or finish name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <option value="FLOOR">Flooring</option>
                <option value="WALL">Wall paint</option>
                <option value="CABINET">Cabinet</option>
                <option value="COUNTERTOP">Countertop</option>
                <option value="BACKSPLASH">Backsplash</option>
              </select>
              <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(newColor) ? newColor : '#c9bda8'} onChange={(e) => setNewColor(e.target.value)} />
              <input type="number" min="0" step="0.01" placeholder="Price in INR" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} required />
              <select value={newType} onChange={(e) => setNewType(e.target.value as 'PER_SQFT' | 'FIXED')}>
                <option value="PER_SQFT">Per sq. ft.</option>
                <option value="FIXED">Fixed price</option>
              </select>
              <button className="primary">Add finish</button>
            </div>
          </form>
          <div className="feature">
            {finishes.map((f) => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '10px 0', borderBottom: '1px solid #eee' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="finish-swatch" style={{ width: 22, height: 22, background: normalizeHex(f.colorHex) }} />
                  <span>
                    <strong>{f.name}</strong>
                    <small className="muted" style={{ display: 'block' }}>
                      {f.category} · {normalizeHex(f.colorHex)}
                    </small>
                  </span>
                </span>
                <button className="secondary" onClick={() => toggle(f)}>
                  {f.active ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </WorkspaceShell>
  );
}

export function SalesWorkspace() {
  const [buyers, setBuyers] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/sales/buyers')
      .then((r) => setBuyers(r.data.buyers))
      .catch(() => setError('Sales access is required. Sign in with the local sales demo account.'));
  }, []);

  async function confirm(id: string) {
    try {
      await api.post(`/designs/${id}/confirm`);
      setBuyers((b) =>
        b.map((x) => ({
          ...x,
          designs: x.designs.map((d: any) => (d.id === id ? { ...d, status: 'CONFIRMED' } : d)),
        }))
      );
    } catch {
      setError('Could not confirm this design. Check buyer assignment and permissions.');
    }
  }

  return (
    <WorkspaceShell title="Sales workspace">
      {error && <p style={{ color: '#a33' }}>{error}</p>}
      <div className="feature">
        {buyers.map((b) => (
          <section key={b.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee' }}>
            <strong>{b.name}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {b.email}
            </div>
            {b.designs.map((d: any) => {
              const finalPaise = (BigInt(d.basePriceSnapshotPaise ?? 0) + BigInt(d.totalUpgradePaise ?? 0)).toString();
              return (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '10px 0' }}>
                  <span>
                    {d.name} · Final Price: {money(finalPaise)} · {d.status}
                  </span>
                  {d.status !== 'CONFIRMED' && (
                    <button className="primary" onClick={() => confirm(d.id)}>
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
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
            Studio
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
        <div className="eyebrow">HomeStudio 3D</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>{title}</h1>
        {children}
      </main>
    </div>
  );
}
