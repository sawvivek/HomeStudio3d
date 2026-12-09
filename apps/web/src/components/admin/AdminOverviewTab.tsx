import {
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Home,
  Layers,
  Palette,
  UserCheck,
  Users,
} from 'lucide-react';
import { formatDate, type AdminMetrics, type AdminTab, type AuditLogItem } from './adminTypes';

type Props = {
  metrics: AdminMetrics;
  recentLogs: AuditLogItem[];
  onSelectTab: (tab: AdminTab) => void;
};

export default function AdminOverviewTab({ metrics, recentLogs, onSelectTab }: Props) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Studio Overview</h2>
          <p className="muted">Live metrics across residential projects, apartment units, and buyer customizations.</p>
        </div>
        <span className="admin-updated">
          <span /> Live database
        </span>
      </div>

      <div className="admin-metrics">
        <div className="admin-metric-card">
          <div className="admin-metric-icon sand">
            <Building2 size={16} />
          </div>
          <span className="muted">Projects</span>
          <strong>{metrics.projects}</strong>
        </div>
        <div className="admin-metric-card">
          <div className="admin-metric-icon blue">
            <Home size={16} />
          </div>
          <span className="muted">Units</span>
          <strong>{metrics.units}</strong>
        </div>
        <div className="admin-metric-card">
          <div className="admin-metric-icon green">
            <Users size={16} />
          </div>
          <span className="muted">Buyers</span>
          <strong>{metrics.buyers}</strong>
        </div>
        <div className="admin-metric-card">
          <div className="admin-metric-icon plum">
            <Layers size={16} />
          </div>
          <span className="muted">Saved designs</span>
          <strong>{metrics.designs}</strong>
        </div>
        <div className="admin-metric-card">
          <div className="admin-metric-icon rose">
            <CheckCircle2 size={16} />
          </div>
          <span className="muted">Confirmed</span>
          <strong>{metrics.confirmed}</strong>
        </div>
      </div>

      <div className="admin-overview-grid">
        <div className="admin-content-card">
          <div className="admin-card-heading">
            <h3>Recent activity</h3>
            <button type="button" className="link-button" onClick={() => onSelectTab('analytics')}>
              View all
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p className="muted admin-empty-copy">No audit events recorded yet.</p>
          ) : (
            <ul className="admin-activity-list">
              {recentLogs.map((log) => (
                <li key={log.id}>
                  <span className="activity-dot" />
                  <span>
                    <strong>{log.action.replaceAll('_', ' ').toLowerCase()}</strong>
                    <small>
                      {log.entity}
                      {log.actor ? ` · by ${log.actor.name}` : ''} · {formatDate(log.createdAt)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="admin-content-card admin-quick-actions">
          <h3>Quick actions</h3>
          <button type="button" onClick={() => onSelectTab('finishes')}>
            <Palette size={15} /> Add or edit finishes <ChevronRight size={14} />
          </button>
          <button type="button" onClick={() => onSelectTab('users')}>
            <UserCheck size={15} /> Assign buyers to sellers <ChevronRight size={14} />
          </button>
          <button type="button" onClick={() => onSelectTab('projects')}>
            <Building2 size={15} /> Manage unit pricing &amp; designs <ChevronRight size={14} />
          </button>
          <button type="button" onClick={() => onSelectTab('analytics')}>
            <ClipboardList size={15} /> View analytics &amp; audit logs <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
