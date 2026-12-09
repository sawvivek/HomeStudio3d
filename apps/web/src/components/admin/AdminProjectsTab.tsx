import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { formatDate, moneyFromPaise, type AdminDesign, type AdminProject, type AdminUnit } from './adminTypes';

type Props = {
  projects: AdminProject[];
  designs: AdminDesign[];
  busyId: string | null;
  unitDraftPrices: Record<string, string>;
  unitDraftAreas: Record<string, string>;
  onPriceDraftChange: (unitId: string, value: string) => void;
  onAreaDraftChange: (unitId: string, value: string) => void;
  onCreateProject: (data: { name: string; slug: string; location: string; description: string }) => Promise<boolean>;
  onToggleProjectPublished: (project: AdminProject) => Promise<void>;
  onSaveUnit: (unit: AdminUnit, nextPublished?: boolean) => Promise<void>;
  onConfirmDesign: (design: AdminDesign) => Promise<void>;
};

export default function AdminProjectsTab({
  projects,
  designs,
  busyId,
  unitDraftPrices,
  unitDraftAreas,
  onPriceDraftChange,
  onAreaDraftChange,
  onCreateProject,
  onToggleProjectPublished,
  onSaveUnit,
  onConfirmDesign,
}: Props) {
  const [showNewProject, setShowNewProject] = useState(false);
  const [projName, setProjName] = useState('');
  const [projSlug, setProjSlug] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [designFilter, setDesignFilter] = useState<'ALL' | 'DRAFT' | 'CONFIRMED'>('ALL');
  const [designSearch, setDesignSearch] = useState('');

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    return designs.filter((d) => {
      if (designFilter !== 'ALL' && d.status !== designFilter) return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.user.name.toLowerCase().includes(q) ||
        d.user.email.toLowerCase().includes(q) ||
        d.unit.name.toLowerCase().includes(q)
      );
    });
  }, [designs, designFilter, designSearch]);

  async function submitProject(e: FormEvent) {
    e.preventDefault();
    const ok = await onCreateProject({
      name: projName.trim(),
      slug: projSlug.trim().toLowerCase(),
      location: projLocation.trim(),
      description: projDesc.trim(),
    });
    if (ok) {
      setProjName('');
      setProjSlug('');
      setProjLocation('');
      setProjDesc('');
      setShowNewProject(false);
    }
  }

  return (
    <section className="admin-panel" style={{ display: 'grid', gap: 22 }}>
      <div>
        <div className="admin-panel-heading">
          <div>
            <h2>Projects &amp; Unit Pricing</h2>
            <p className="muted">Publish or hide residential projects and adjust base prices or areas per apartment unit.</p>
          </div>
          <button type="button" className="secondary" onClick={() => setShowNewProject((v) => !v)}>
            <Plus size={14} /> {showNewProject ? 'Close form' : 'New project'}
          </button>
        </div>

        {showNewProject && (
          <form className="admin-add-finish" onSubmit={submitProject}>
            <div className="finish-form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
              <input placeholder="Project name" value={projName} onChange={(e) => setProjName(e.target.value)} required />
              <input placeholder="slug (e.g. skyline-heights)" value={projSlug} onChange={(e) => setProjSlug(e.target.value)} required />
              <input placeholder="Location (City, State)" value={projLocation} onChange={(e) => setProjLocation(e.target.value)} required />
              <input placeholder="Short description" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} required />
              <button type="submit" className="primary" disabled={busyId === 'new-project'}>
                Create project
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'grid', gap: 14 }}>
          {projects.map((p) => (
            <div key={p.id} className="admin-content-card">
              <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3>{p.name}</h3>
                  <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
                    {p.location} · <code>{p.slug}</code>
                  </p>
                </div>
                <button
                  type="button"
                  className={`finish-status-toggle ${p.published ? 'is-active' : ''}`}
                  disabled={busyId === p.id}
                  onClick={() => void onToggleProjectPublished(p)}
                >
                  <span />
                  {p.published ? 'Published' : 'Hidden'}
                </button>
              </div>

              {p.units.length === 0 ? (
                <p className="muted admin-empty-copy">No units configured in this project yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Area (sq.ft.)</th>
                        <th>Base price (INR)</th>
                        <th>Designs</th>
                        <th>Status</th>
                        <th>Save</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.units.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <strong>
                              {u.configuration} · {u.name}
                            </strong>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="100"
                              step="1"
                              className="admin-unit-input"
                              value={unitDraftAreas[u.id] ?? String(u.areaSqFt)}
                              onChange={(e) => onAreaDraftChange(u.id, e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="1000"
                              className="admin-unit-input wide"
                              value={unitDraftPrices[u.id] ?? String(Math.round(Number(u.basePricePaise) / 100))}
                              onChange={(e) => onPriceDraftChange(u.id, e.target.value)}
                            />
                          </td>
                          <td>{u._count?.designs ?? 0}</td>
                          <td>
                            <button
                              type="button"
                              className={`finish-status-toggle ${u.published ? 'is-active' : ''}`}
                              disabled={busyId === u.id}
                              onClick={() => void onSaveUnit(u, !u.published)}
                            >
                              <span />
                              {u.published ? 'Live' : 'Hidden'}
                            </button>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="secondary"
                              disabled={busyId === u.id}
                              onClick={() => void onSaveUnit(u)}
                            >
                              {busyId === u.id ? 'Saving…' : 'Update'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="admin-content-card">
        <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3>All Buyer Designs</h3>
            <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
              Review saved configurations across all buyers and confirm ready orders.
            </p>
          </div>
          <span className="admin-total">{filteredDesigns.length} shown</span>
        </div>

        <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
          <div className="admin-category-filters">
            {(['ALL', 'DRAFT', 'CONFIRMED'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={designFilter === s ? 'active' : ''}
                onClick={() => setDesignFilter(s)}
              >
                {s === 'ALL' ? `All (${designs.length})` : s}
              </button>
            ))}
          </div>
          <div className="admin-search compact">
            <input
              placeholder="Search buyer, unit, design…"
              value={designSearch}
              onChange={(e) => setDesignSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
            />
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Design</th>
                <th>Buyer</th>
                <th>Unit</th>
                <th>Final price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDesigns.map((d) => {
                const finalPaise = (
                  BigInt(d.basePriceSnapshotPaise ?? 0) + BigInt(d.totalUpgradePaise ?? 0)
                ).toString();
                return (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{formatDate(d.updatedAt)}</div>
                    </td>
                    <td>
                      <strong>{d.user.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{d.user.email}</div>
                    </td>
                    <td>
                      {d.unit.configuration} · {d.unit.name}
                    </td>
                    <td>
                      <strong>{moneyFromPaise(finalPaise)}</strong>
                    </td>
                    <td>
                      <span className={`role-badge ${d.status === 'CONFIRMED' ? 'buyer' : ''}`}>{d.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Link to={`/designs/${d.id}`} className="secondary" style={{ textDecoration: 'none', padding: '6px 9px' }}>
                          View
                        </Link>
                        {d.status !== 'CONFIRMED' && (
                          <button
                            type="button"
                            className="primary"
                            style={{ padding: '6px 10px' }}
                            disabled={busyId === d.id}
                            onClick={() => void onConfirmDesign(d)}
                          >
                            {busyId === d.id ? 'Confirming…' : 'Confirm'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredDesigns.length === 0 && (
                <tr>
                  <td colSpan={6} className="admin-no-results">
                    No designs match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
