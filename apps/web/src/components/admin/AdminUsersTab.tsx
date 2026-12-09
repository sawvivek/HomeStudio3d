import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Search, UserCheck } from 'lucide-react';
import { formatDate, ROLE_DISPLAY, type AdminUser, type Role, type SalesAssignmentItem } from './adminTypes';

type Props = {
  users: AdminUser[];
  assignments: SalesAssignmentItem[];
  currentUserId?: string;
  busyId: string | null;
  assigning: boolean;
  onChangeRole: (userId: string, role: Role) => Promise<void>;
  onAssign: (salesId: string, buyerId: string) => Promise<void>;
  onUnassign: (assignmentId: string) => Promise<void>;
};

export default function AdminUsersTab({
  users,
  assignments,
  currentUserId,
  busyId,
  assigning,
  onChangeRole,
  onAssign,
  onUnassign,
}: Props) {
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | Role>('ALL');
  const [selectedSalesId, setSelectedSalesId] = useState(() => users.find((u) => u.role === 'SALES_EXECUTIVE')?.id ?? '');
  const [selectedBuyerId, setSelectedBuyerId] = useState(() => users.find((u) => u.role === 'BUYER')?.id ?? '');

  const sellers = useMemo(() => users.filter((u) => u.role === 'SALES_EXECUTIVE'), [users]);
  const buyers = useMemo(() => users.filter((u) => u.role === 'BUYER'), [users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, userSearch, userRoleFilter]);

  async function submitAssignment(e: FormEvent) {
    e.preventDefault();
    const salesId = selectedSalesId || sellers[0]?.id || '';
    const buyerId = selectedBuyerId || buyers[0]?.id || '';
    if (!salesId || !buyerId) return;
    await onAssign(salesId, buyerId);
  }

  return (
    <section className="admin-panel" style={{ display: 'grid', gap: 22 }}>
      <div>
        <div className="admin-panel-heading">
          <div>
            <h2>Users &amp; Role Management</h2>
            <p className="muted">Promote accounts to Seller or Admin, or review all registered Buyer accounts.</p>
          </div>
          <span className="admin-total">{users.length} accounts</span>
        </div>

        <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
          <div className="admin-category-filters">
            {(['ALL', 'BUYER', 'SALES_EXECUTIVE', 'ADMIN'] as const).map((r) => (
              <button
                key={r}
                type="button"
                className={userRoleFilter === r ? 'active' : ''}
                onClick={() => setUserRoleFilter(r)}
              >
                {r === 'ALL' ? `All (${users.length})` : ROLE_DISPLAY[r]}
              </button>
            ))}
          </div>
          <div className="admin-search compact" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Search size={14} className="muted" />
            <input
              placeholder="Search name or email…"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
            />
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Designs</th>
                <th>Joined</th>
                <th>Change role</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isSelf = currentUserId === u.id;
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="admin-user-cell">
                        <span className="admin-avatar">{u.name.charAt(0).toUpperCase()}</span>
                        <span>
                          <strong>
                            {u.name} {isSelf ? '(You)' : ''}
                          </strong>
                          <small>{u.email}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${u.role.toLowerCase()}`}>{ROLE_DISPLAY[u.role]}</span>
                    </td>
                    <td>{u._count?.designs ?? 0}</td>
                    <td className="admin-date">{formatDate(u.createdAt)}</td>
                    <td>
                      <select
                        className="admin-role-select"
                        value={u.role}
                        disabled={busyId === u.id || isSelf}
                        title={isSelf ? 'You cannot demote your own active Admin session' : 'Change role'}
                        onChange={(e) => void onChangeRole(u.id, e.target.value as Role)}
                      >
                        <option value="BUYER">Buyer</option>
                        <option value="SALES_EXECUTIVE">Seller</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="admin-no-results">
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-content-card">
        <div className="admin-card-heading">
          <div>
            <h3>Seller &amp; Buyer Assignments</h3>
            <p className="muted" style={{ fontSize: 12, margin: '4px 0 0' }}>
              Assign Buyers to Seller accounts so Sellers can view and confirm their saved designs on `/sales`.
            </p>
          </div>
          <span className="admin-total">{assignments.length} active</span>
        </div>

        <form className="admin-assignment-form" onSubmit={submitAssignment}>
          <select
            className="admin-role-select"
            value={selectedSalesId || sellers[0]?.id || ''}
            onChange={(e) => setSelectedSalesId(e.target.value)}
            required
          >
            <option value="">Select Seller…</option>
            {sellers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>
          <ArrowRight size={14} className="muted" />
          <select
            className="admin-role-select"
            value={selectedBuyerId || buyers[0]?.id || ''}
            onChange={(e) => setSelectedBuyerId(e.target.value)}
            required
          >
            <option value="">Select Buyer…</option>
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.email})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="primary"
            disabled={assigning || sellers.length === 0 || buyers.length === 0}
          >
            <UserCheck size={14} /> {assigning ? 'Assigning…' : 'Assign buyer'}
          </button>
        </form>

        {assignments.length === 0 ? (
          <p className="muted admin-empty-copy">No seller-to-buyer assignments created yet.</p>
        ) : (
          <div className="admin-table-wrap" style={{ marginTop: 12 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Seller</th>
                  <th>Buyer</th>
                  <th>Assigned on</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.sales.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{a.sales.email}</div>
                    </td>
                    <td>
                      <strong>{a.buyer.name}</strong>
                      <div className="muted" style={{ fontSize: 11 }}>{a.buyer.email}</div>
                    </td>
                    <td className="admin-date">{formatDate(a.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="secondary"
                        disabled={busyId === a.id}
                        onClick={() => void onUnassign(a.id)}
                      >
                        Unassign
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
