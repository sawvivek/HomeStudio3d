import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';
import { api } from '../lib/api';
import { normalizeHex } from '../lib/colorResolver';

const money = (paise: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

export default function DesignDetail() {
  const { id } = useParams();
  const { data: currentUser } = useCurrentUser();
  const [design, setDesign] = useState<any>(null);
  const [error, setError] = useState('');
  const [share, setShare] = useState('');

  useEffect(() => {
    api
      .get(`/designs/${id}`)
      .then((r) => setDesign(r.data.design))
      .catch(() => setError('Design not found or you do not have permission to view it.'));
  }, [id]);

  async function makeShare() {
    try {
      const r = await api.post(`/designs/${id}/share`);
      const url = `${window.location.origin}/shared/${r.data.shareToken}`;
      await navigator.clipboard.writeText(url);
      setShare('Share link copied to clipboard.');
    } catch {
      setShare('Could not create share link.');
    }
  }

  const finalPaise = design
    ? (BigInt(design.basePriceSnapshotPaise) + BigInt(design.totalUpgradePaise)).toString()
    : '0';

  const isOwner = !design?.user?.id || !currentUser?.id || design.user.id === currentUser.id;
  const backPath =
    currentUser && currentUser.role !== 'BUYER' ? dashboardForRole[currentUser.role] : '/designs';
  const backLabel =
    currentUser?.role === 'ADMIN'
      ? 'Back to admin'
      : currentUser?.role === 'SALES_EXECUTIVE'
        ? 'Back to seller'
        : 'Back to designs';

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to={backPath} className="secondary" style={{ textDecoration: 'none' }}>
          {backLabel}
        </Link>
      </AccountHeader>
      <main className="page">
        {error ? (
          <p>{error}</p>
        ) : !design ? (
          <p>Loading design…</p>
        ) : (
          <>
            <div className="eyebrow">{design.status}</div>
            <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>{design.name}</h1>
            <p className="muted">
              {design.unit.project?.name ? `${design.unit.project.name} · ` : ''}
              {design.unit.configuration} · {design.unit.name} · Final Price
            </p>
            {!isOwner && design.user && (
              <p className="muted" style={{ fontSize: 13 }}>
                Buyer: <strong>{design.user.name}</strong> ({design.user.email})
              </p>
            )}
            <h2>{money(finalPaise)}</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to={`/studio?designId=${design.id}`} className="primary" style={{ textDecoration: 'none' }}>
                Open in 3D Studio
              </Link>
              {isOwner && (
                <button className="secondary" onClick={makeShare}>
                  Create share link
                </button>
              )}
            </div>
            {share && <p className="muted">{share}</p>}
            <div className="feature" style={{ maxWidth: 760, marginTop: 22 }}>
              <h3>Colour &amp; finish selections</h3>
              {design.selections.map((s: any) => (
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '12px 0',
                    borderTop: '1px solid #eee',
                  }}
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
          </>
        )}
      </main>
    </div>
  );
}
