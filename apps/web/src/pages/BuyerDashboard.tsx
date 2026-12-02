import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Clock3, Layers3, Search, Sparkles } from 'lucide-react';
import AccountHeader, { useCurrentUser } from '../components/AccountHeader';
import { api } from '../lib/api';

type Design = {
  id: string;
  name: string;
  status: string;
  basePriceSnapshotPaise?: string | number;
  totalUpgradePaise?: string | number;
  unit?: { name?: string; project?: { name?: string } };
};

const money = (paise: string | number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(paise) / 100
  );

const finalOf = (design: Design) =>
  (BigInt(design.basePriceSnapshotPaise ?? 0) + BigInt(design.totalUpgradePaise ?? 0)).toString();

export default function BuyerDashboard() {
  const [designs, setDesigns] = useState<Design[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'CONFIRMED'>('ALL');
  const [search, setSearch] = useState('');
  const { data: user } = useCurrentUser();

  async function loadDesigns() {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/designs');
      setDesigns(response.data.designs);
    } catch {
      setError('Please sign in again to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDesigns();
  }, []);

  const visibleDesigns = useMemo(() => {
    const query = search.trim().toLowerCase();
    return designs.filter((design) => {
      const matchesStatus = filter === 'ALL' || design.status === filter;
      const matchesSearch =
        !query ||
        [design.name, design.unit?.name, design.unit?.project?.name]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [designs, filter, search]);

  const confirmedCount = designs.filter((design) => design.status === 'CONFIRMED').length;
  const latestPrice = designs[0] ? money(finalOf(designs[0])) : '—';

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/projects" className="secondary dashboard-header-link" style={{ textDecoration: 'none' }}>
          Explore homes
        </Link>
        <Link to="/studio" className="pill dashboard-header-link" style={{ textDecoration: 'none' }}>
          Try 3D studio
        </Link>
      </AccountHeader>
      <main className="page buyer-dashboard">
        <section className="dashboard-welcome">
          <div>
            <div className="eyebrow">Your home, your way</div>
            <h1>{user?.name ? `Welcome back, ${user.name.split(' ')[0]}` : 'Welcome to your home studio'}</h1>
            <p className="muted">Pick up where you left off and keep every finish choice in one place.</p>
            <div className="dashboard-actions">
              <Link to="/studio" className="primary dashboard-action" style={{ textDecoration: 'none' }}>
                <Sparkles size={16} aria-hidden="true" />
                Try 3D studio
              </Link>
              <Link to="/projects" className="secondary dashboard-action" style={{ textDecoration: 'none' }}>
                Explore homes
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="dashboard-welcome-art" aria-hidden="true">
            <img src="/auth-living-room.png" alt="" />
            <span className="dashboard-welcome-art-label">A space shaped around you</span>
            <span className="dashboard-welcome-art-note">Explore finishes in your 3D studio</span>
          </div>
        </section>

        <section className="dashboard-metrics" aria-label="Design overview">
          <article className="dashboard-metric">
            <span className="dashboard-metric-icon"><Layers3 size={18} /></span>
            <span className="muted">Saved designs</span>
            <strong>{loading ? '—' : designs.length}</strong>
            <small>All your saved spaces</small>
          </article>
          <article className="dashboard-metric">
            <span className="dashboard-metric-icon success"><CheckCircle2 size={18} /></span>
            <span className="muted">Confirmed</span>
            <strong>{loading ? '—' : confirmedCount}</strong>
            <small>Ready for the next step</small>
          </article>
          <article className="dashboard-metric">
            <span className="dashboard-metric-icon warm"><Clock3 size={18} /></span>
            <span className="muted">Latest estimate</span>
            <strong className="dashboard-price">{loading ? '—' : latestPrice}</strong>
            <small>From your most recent design</small>
          </article>
        </section>

        <section className="dashboard-designs">
          <div className="dashboard-section-heading">
            <div>
              <div className="eyebrow">Your collection</div>
              <h2>Recent designs</h2>
            </div>
            <Link to="/designs" className="dashboard-view-all">
              View all designs <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="design-toolbar">
            <div className="design-filters" aria-label="Filter designs">
              {(['ALL', 'DRAFT', 'CONFIRMED'] as const).map((value) => (
                <button
                  type="button"
                  key={value}
                  className={`design-filter ${filter === value ? 'active' : ''}`}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {value === 'ALL' ? 'All designs' : value === 'DRAFT' ? 'In progress' : 'Confirmed'}
                </button>
              ))}
            </div>
            <label className="design-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search designs</span>
              <input
                type="search"
                placeholder="Search designs"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          {error && (
            <div className="dashboard-message error" role="alert">
              <span>{error}</span>
              <button type="button" className="secondary" onClick={() => void loadDesigns()}>Try again</button>
            </div>
          )}
          {loading && <div className="dashboard-message">Loading your saved designs…</div>}
          {!loading && !error && !designs.length && (
            <div className="dashboard-empty">
              <span className="dashboard-empty-icon"><Sparkles size={22} /></span>
              <h3>Your next favourite space starts here</h3>
              <p className="muted">Create a design in the 3D studio and it will be waiting for you here.</p>
              <Link to="/studio" className="primary" style={{ textDecoration: 'none' }}>Start designing</Link>
            </div>
          )}
          {!loading && !error && designs.length > 0 && visibleDesigns.length === 0 && (
            <div className="dashboard-message">No designs match these filters. Try another search or status.</div>
          )}
          <div className="grid-cards dashboard-design-grid">
            {visibleDesigns.slice(0, 6).map((design) => (
              <article className="dashboard-design-card" key={design.id}>
                <div className="design-card-art" aria-hidden="true">
                  <span className={`design-card-status ${design.status === 'CONFIRMED' ? 'confirmed' : ''}`}>{design.status === 'CONFIRMED' ? 'Confirmed' : 'In progress'}</span>
                  <div className="design-card-window" />
                  <div className="design-card-room" />
                </div>
                <div className="dashboard-design-card-content">
                  <p className="muted dashboard-location">
                    {design.unit?.project?.name ?? 'Your project'}{design.unit?.name ? ` · ${design.unit.name}` : ''}
                  </p>
                  <h3>{design.name}</h3>
                  <div className="dashboard-design-card-footer">
                    <span><small>Estimated total</small><strong>{money(finalOf(design))}</strong></span>
                    <Link to={`/designs/${design.id}`} aria-label={`Open ${design.name}`}>
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
