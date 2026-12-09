import { useMemo, useState } from 'react';
import { Layers, Sparkles } from 'lucide-react';
import { normalizeHex } from '../../lib/colorResolver';
import { CATEGORY_LABEL, formatDate, moneyFromPaise, type AnalyticsData, type AuditLogItem } from './adminTypes';

type Props = {
  analytics: AnalyticsData | null;
  auditLogs: AuditLogItem[];
};

export default function AdminAnalyticsTab({ analytics, auditLogs }: Props) {
  const [auditSearch, setAuditSearch] = useState('');

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        (l.actor?.name ?? '').toLowerCase().includes(q) ||
        (l.actor?.email ?? '').toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const maxSelectedCount = useMemo(
    () => Math.max(1, ...(analytics?.mostSelected.map((m) => m.count) ?? [1])),
    [analytics]
  );

  return (
    <section className="admin-panel" style={{ display: 'grid', gap: 18 }}>
      <div className="admin-panel-heading">
        <div>
          <h2>Analytics &amp; Audit Logs</h2>
          <p className="muted">Upgrade averages, popular buyer finishes, and complete admin/system change history.</p>
        </div>
        <span className="admin-total">{auditLogs.length} audit entries</span>
      </div>

      {analytics && (
        <>
          <div className="analytics-summary">
            <div className="admin-metric-card">
              <div className="admin-analytics-icon">
                <Layers size={18} />
              </div>
              <span className="muted">Total saved designs ({analytics.confirmedCount ?? 0} confirmed)</span>
              <strong>{analytics.designs}</strong>
            </div>
            <div className="admin-metric-card">
              <div className="admin-analytics-icon">
                <Sparkles size={18} />
              </div>
              <span className="muted">Average finish upgrade per design</span>
              <strong>{moneyFromPaise(analytics.averageUpgradePaise)}</strong>
            </div>
          </div>

          <div className="admin-content-card popular-finishes">
            <div className="admin-card-heading">
              <h3>Most Selected Finishes</h3>
              <span className="muted">Top {analytics.mostSelected.length} across saved designs</span>
            </div>
            {analytics.mostSelected.length === 0 ? (
              <p className="muted admin-empty-copy">No finish selections recorded yet.</p>
            ) : (
              analytics.mostSelected.map((item, idx) => (
                <div key={item.id ?? item.finishId ?? idx} className="popular-finish-row">
                  <span className="popular-rank">#{idx + 1}</span>
                  <span className="popular-finish-name">
                    <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {item.colorHex && (
                        <span
                          className="finish-swatch"
                          style={{ width: 12, height: 12, borderRadius: 3, background: normalizeHex(item.colorHex) }}
                        />
                      )}
                      {item.name ?? 'Finish'}
                    </strong>
                    <small>{CATEGORY_LABEL[item.category ?? ''] ?? item.category ?? ''}</small>
                  </span>
                  <span className="popular-bar">
                    <i style={{ width: `${Math.round((item.count / maxSelectedCount) * 100)}%` }} />
                  </span>
                  <span className="popular-count">{item.count}</span>
                </div>
              ))
            )}
          </div>
        </>
      )}

      <div className="admin-content-card">
        <div className="admin-card-heading" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3>Audit Log History</h3>
            <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
              Latest 100 security, catalogue, pricing, and role events.
            </p>
          </div>
          <div className="admin-search compact">
            <input
              placeholder="Filter action, actor, entity…"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
            />
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Entity</th>
                <th>Details</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {filteredAuditLogs.map((l) => (
                <tr key={l.id}>
                  <td>
                    <strong>{l.action.replaceAll('_', ' ')}</strong>
                  </td>
                  <td>
                    {l.actor ? (
                      <>
                        <strong>{l.actor.name}</strong>
                        <div className="muted" style={{ fontSize: 11 }}>{l.actor.email}</div>
                      </>
                    ) : (
                      <span className="muted">System</span>
                    )}
                  </td>
                  <td>{l.entity}</td>
                  <td className="muted" style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {l.metadata ? JSON.stringify(l.metadata) : l.entityId ?? '—'}
                  </td>
                  <td className="admin-date">{formatDate(l.createdAt)}</td>
                </tr>
              ))}
              {filteredAuditLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="admin-no-results">
                    No matching audit entries.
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
