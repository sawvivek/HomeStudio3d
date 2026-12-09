import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { normalizeHex, resolveColorInput } from '../../lib/colorResolver';
import {
  CATEGORIES,
  CATEGORY_LABEL,
  moneyFromPaise,
  type AdminFinish,
  type FinishCategory,
  type PricingType,
} from './adminTypes';

export type FinishPayload = {
  name: string;
  category: FinishCategory;
  colorHex: string;
  pricePaise: number;
  pricingType: PricingType;
};

type Props = {
  finishes: AdminFinish[];
  busyId: string | null;
  addingFinish: boolean;
  onAdd: (payload: FinishPayload) => Promise<boolean>;
  onSaveEdit: (id: string, payload: FinishPayload) => Promise<boolean>;
  onToggle: (finish: AdminFinish) => Promise<void>;
  onArchive: (finish: AdminFinish) => Promise<void>;
};

export default function AdminFinishesTab({
  finishes,
  busyId,
  addingFinish,
  onAdd,
  onSaveEdit,
  onToggle,
  onArchive,
}: Props) {
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<FinishCategory>('FLOOR');
  const [newColorInput, setNewColorInput] = useState('#c9bda8');
  const [newPriceInr, setNewPriceInr] = useState('0');
  const [newType, setNewType] = useState<PricingType>('PER_SQFT');

  const [finishSearch, setFinishSearch] = useState('');
  const [finishCategoryFilter, setFinishCategoryFilter] = useState<string>('ALL');
  const [finishStatusFilter, setFinishStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [editingFinishId, setEditingFinishId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<FinishCategory>('FLOOR');
  const [editColorInput, setEditColorInput] = useState('#c9bda8');
  const [editPriceInr, setEditPriceInr] = useState('0');
  const [editType, setEditType] = useState<PricingType>('PER_SQFT');

  const resolvedNewHex = useMemo(
    () => resolveColorInput(newColorInput)?.hex ?? normalizeHex(newColorInput),
    [newColorInput]
  );
  const resolvedEditHex = useMemo(
    () => resolveColorInput(editColorInput)?.hex ?? normalizeHex(editColorInput),
    [editColorInput]
  );

  const filteredFinishes = useMemo(() => {
    const q = finishSearch.trim().toLowerCase();
    return finishes.filter((f) => {
      if (finishCategoryFilter !== 'ALL' && f.category !== finishCategoryFilter) return false;
      if (finishStatusFilter === 'ACTIVE' && !f.active) return false;
      if (finishStatusFilter === 'DISABLED' && f.active) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || (f.colorHex ?? '').toLowerCase().includes(q);
    });
  }, [finishes, finishSearch, finishCategoryFilter, finishStatusFilter]);

  async function submitCreate(e: FormEvent) {
    e.preventDefault();
    const ok = await onAdd({
      name: newName.trim(),
      category: newCategory,
      colorHex: resolvedNewHex,
      pricePaise: Math.max(0, Math.round(Number(newPriceInr) * 100)),
      pricingType: newType,
    });
    if (ok) {
      setNewName('');
      setNewPriceInr('0');
    }
  }

  function startEdit(f: AdminFinish) {
    setEditingFinishId(f.id);
    setEditName(f.name);
    setEditCategory((CATEGORIES.includes(f.category as FinishCategory) ? f.category : 'FLOOR') as FinishCategory);
    setEditColorInput(normalizeHex(f.colorHex));
    setEditPriceInr(String(Number(f.pricePaise) / 100));
    setEditType(f.pricingType);
  }

  async function submitEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingFinishId) return;
    const ok = await onSaveEdit(editingFinishId, {
      name: editName.trim(),
      category: editCategory,
      colorHex: resolvedEditHex,
      pricePaise: Math.max(0, Math.round(Number(editPriceInr) * 100)),
      pricingType: editType,
    });
    if (ok) setEditingFinishId(null);
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Finish Catalogue</h2>
          <p className="muted">Add, edit, price, filter, and activate or archive apartment surface finishes.</p>
        </div>
        <span className="admin-total">{finishes.length} finishes</span>
      </div>

      <form className="admin-add-finish" onSubmit={submitCreate}>
        <div className="admin-form-heading">
          <span className="admin-add-icon">
            <Plus size={15} />
          </span>
          <span>
            <strong>Add a new colour / finish</strong>
            <small>Type a hex code (#7b9e87) or colour name (Sage Green) — applies to all matching room surfaces</small>
          </span>
        </div>
        <div className="finish-form-grid admin-finish-create-grid">
          <input
            placeholder="Finish name (e.g. Warm Travertine)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as FinishCategory)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
          <input
            type="color"
            aria-label="Colour picker"
            value={resolvedNewHex}
            onChange={(e) => setNewColorInput(e.target.value)}
          />
          <input
            placeholder="Colour name or #hex"
            value={newColorInput}
            onChange={(e) => setNewColorInput(e.target.value)}
            title={`Resolved hex: ${resolvedNewHex}`}
          />
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Price (INR)"
            value={newPriceInr}
            onChange={(e) => setNewPriceInr(e.target.value)}
            required
          />
          <select value={newType} onChange={(e) => setNewType(e.target.value as PricingType)}>
            <option value="PER_SQFT">Per sq. ft.</option>
            <option value="FIXED">Fixed price</option>
          </select>
          <button type="submit" className="primary" disabled={addingFinish}>
            <Plus size={14} /> {addingFinish ? 'Adding…' : 'Add finish'}
          </button>
        </div>
      </form>

      {editingFinishId && (
        <form className="admin-add-finish" style={{ borderColor: '#ccb79d', background: '#fdf9f2' }} onSubmit={submitEdit}>
          <div className="admin-form-heading" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="admin-finish-swatch" style={{ width: 28, height: 28, background: resolvedEditHex }} />
              <span>
                <strong>Editing finish: {editName}</strong>
                <small>Preview hex: {resolvedEditHex}</small>
              </span>
            </div>
            <button type="button" className="secondary" onClick={() => setEditingFinishId(null)}>
              Cancel
            </button>
          </div>
          <div className="finish-form-grid admin-finish-create-grid">
            <input value={editName} onChange={(e) => setEditName(e.target.value)} required />
            <select value={editCategory} onChange={(e) => setEditCategory(e.target.value as FinishCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
            <input type="color" value={resolvedEditHex} onChange={(e) => setEditColorInput(e.target.value)} />
            <input value={editColorInput} onChange={(e) => setEditColorInput(e.target.value)} placeholder="Colour name or #hex" />
            <input type="number" min="0" step="0.01" value={editPriceInr} onChange={(e) => setEditPriceInr(e.target.value)} required />
            <select value={editType} onChange={(e) => setEditType(e.target.value as PricingType)}>
              <option value="PER_SQFT">Per sq. ft.</option>
              <option value="FIXED">Fixed price</option>
            </select>
            <button type="submit" className="primary" disabled={busyId === editingFinishId}>
              {busyId === editingFinishId ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}

      <div className="admin-catalog-toolbar" style={{ flexWrap: 'wrap' }}>
        <div className="admin-category-filters">
          <button
            type="button"
            className={finishCategoryFilter === 'ALL' ? 'active' : ''}
            onClick={() => setFinishCategoryFilter('ALL')}
          >
            All ({finishes.length})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={finishCategoryFilter === c ? 'active' : ''}
              onClick={() => setFinishCategoryFilter(c)}
            >
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="admin-role-select"
            value={finishStatusFilter}
            onChange={(e) => setFinishStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'DISABLED')}
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active only</option>
            <option value="DISABLED">Disabled only</option>
          </select>
          <div className="admin-search compact">
            <input
              placeholder="Search finish or #hex…"
              value={finishSearch}
              onChange={(e) => setFinishSearch(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', border: '1px solid #e4dfd6', borderRadius: 6, fontSize: 12 }}
            />
          </div>
        </div>
      </div>

      {filteredFinishes.length === 0 ? (
        <div className="admin-no-results">No finishes match your filter.</div>
      ) : (
        <div className="admin-finish-grid">
          {filteredFinishes.map((f) => {
            const hex = normalizeHex(f.colorHex);
            const priceText =
              Number(f.pricePaise) === 0
                ? 'Included'
                : `${moneyFromPaise(f.pricePaise)}${f.pricingType === 'PER_SQFT' ? '/sq.ft.' : ' fixed'}`;
            const usedCount = f._count?.selections ?? 0;
            return (
              <div key={f.id} className={`admin-finish-card ${f.active ? '' : 'disabled'}`}>
                <span className="admin-finish-swatch" style={{ background: hex }} />
                <span className="admin-finish-info">
                  <span className="admin-finish-category">{CATEGORY_LABEL[f.category] ?? f.category}</span>
                  <strong>{f.name}</strong>
                  <small>
                    {hex} · {priceText}
                    {usedCount > 0 ? ` · ${usedCount} selection${usedCount > 1 ? 's' : ''}` : ''}
                  </small>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="secondary"
                    style={{ padding: '6px 8px' }}
                    title="Edit finish"
                    onClick={() => startEdit(f)}
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    className={`finish-status-toggle ${f.active ? 'is-active' : ''}`}
                    disabled={busyId === f.id}
                    onClick={() => void onToggle(f)}
                  >
                    <span />
                    {f.active ? 'Active' : 'Disabled'}
                  </button>
                  {usedCount === 0 && f.active && (
                    <button
                      type="button"
                      className="secondary"
                      style={{ padding: '6px 8px' }}
                      title="Archive finish"
                      disabled={busyId === f.id}
                      onClick={() => void onArchive(f)}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
