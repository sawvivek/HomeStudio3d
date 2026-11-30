import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { normalizeHex } from '../lib/colorResolver';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export default function SharedDesign() {
  const { token } = useParams();
  const [design, setDesign] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/share/${token}`)
      .then((r) => setDesign(r.data.design))
      .catch(() => setError('This share link is invalid or has been revoked.'));
  }, [token]);

  const finalPaise = design
    ? (BigInt(design.basePriceSnapshotPaise) + BigInt(design.totalUpgradePaise)).toString()
    : '0';

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <span className="muted">Read-only shared design</span>
      </header>
      <main className="page">
        {error ? (
          <p>{error}</p>
        ) : !design ? (
          <p>Loading shared design…</p>
        ) : (
          <>
            <div className="eyebrow">Shared home design</div>
            <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>{design.name}</h1>
            <p className="muted">
              {design.unit.project.name} · {design.unit.name} · {design.unit.configuration}
            </p>
            <div className="feature" style={{ maxWidth: 700 }}>
              <small className="muted">Final Price</small>
              <h2 style={{ marginTop: 4 }}>{money(finalPaise)}</h2>
              <p className="muted" style={{ fontSize: 12 }}>
                Indicative · taxes excluded
              </p>
              <h3>Selected colours & finishes</h3>
              {design.selections.map((s: any) => (
                <div
                  key={s.surface.slotKey}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '10px 0', borderTop: '1px solid #eee' }}
                >
                  <span>
                    {s.surface.name} · {s.surface.slotKey}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="finish-swatch" style={{ width: 18, height: 18, background: normalizeHex(s.finish.colorHex) }} />
                    <strong>{s.finish.name}</strong>
                    <code className="hex-code">{normalizeHex(s.finish.colorHex)}</code>
                  </span>
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 20 }}>
              This link is read-only. The owner's account information is not shared.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
