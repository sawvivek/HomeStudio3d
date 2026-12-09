import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Compass,
  IndianRupee,
  Palette,
  Share2,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';
import FinishPalettePreview from '../components/FinishPalettePreview';
import { api } from '../lib/api';
import {
  formatInrFromPaise,
  ROOMS_BY_CONFIG,
  type FinishItem,
  type ProjectItem,
} from '../lib/catalog';

const money = formatInrFromPaise;

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Choose your apartment layout',
    summary:
      'Compare 1 BHK, 2 BHK, and 3 BHK homes by total area, included rooms, and starting Final Price before launching the interactive 3D model.',
    tip: 'Pick any unit below and click Customize in 3D to load that exact layout automatically.',
    icon: Building2,
    actionLabel: 'Jump to available units',
    actionHref: '#residences',
  },
  {
    step: '02',
    title: 'Customize room by room in 3D',
    summary:
      'Explore your home in Dollhouse or first-person Walkthrough mode, test Studio, Day, and Evening lighting, and click walls, floors, cabinets, countertops, or backsplashes.',
    tip: 'Use the catalogue swatches to lock pricing, or type any colour name or #hex to preview custom shades.',
    icon: Palette,
    actionLabel: 'Open 3D Studio',
    actionTo: '/studio',
  },
  {
    step: '03',
    title: 'See one transparent Final Price',
    summary:
      'Builder-standard ceramic floors, wall paints, and laminate kitchen finishes are included in the base price. Only upgrades above standard add to your live Final Price.',
    tip: 'Reset individual rooms or the entire home back to builder standard at any time with one click.',
    icon: IndianRupee,
    actionLabel: 'Try pricing live in 3D',
    actionTo: '/studio',
  },
  {
    step: '04',
    title: 'Save drafts, share & confirm',
    summary:
      'Sign in as a Buyer to save unlimited design drafts, edit them anytime, generate read-only links for family feedback, and have your assigned Home Advisor confirm your final build.',
    tip: 'Confirmed orders lock your finish selections and pricing snapshot cleanly for handover.',
    icon: Share2,
    actionLabel: 'Create Buyer or Seller account',
    actionTo: '/login',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Do I need an account before trying the 3D Studio?',
    a: 'No. You can open any 1 BHK, 2 BHK, or 3 BHK apartment in the 3D Studio immediately as a guest, preview finishes, and see live pricing. Create or sign in to a Buyer account whenever you want to save drafts or generate share links.',
  },
  {
    q: 'How is the Final Price calculated while I customize?',
    a: 'Every room surface comes with a builder-standard finish included in the unit base price. Choosing a higher-tier finish adds only the upgrade difference (multiplied by room sq. ft. for flooring/walls, or a fixed rate for kitchen upgrades). Switching to a lower-cost option never subtracts below the base price.',
  },
  {
    q: 'Are custom hex colours saved with my design?',
    a: 'Catalogue swatches store authoritative pricing and reload identically when reopened. Typing a custom hex or colour name that is not in the catalogue previews instantly in 3D, and the Studio clearly reminds you to select a catalogue swatch when saving.',
  },
  {
    q: 'Can I edit a saved design or compare multiple options?',
    a: 'Yes. Open any saved DRAFT from My Designs or your Buyer Workspace to update it directly, or save a separate copy with a new name to compare looks side by side.',
  },
  {
    q: 'What happens once a Seller confirms my design?',
    a: 'Your assigned Seller or Admin reviews your finish breakdown and marks the order CONFIRMED. Confirmed designs become read-only so your finalized selections remain preserved, while you can still clone a new copy anytime.',
  },
];

export default function Projects() {
  const { data: currentUser } = useCurrentUser();
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));
  const dashboardPath = currentUser ? dashboardForRole[currentUser.role] : '/dashboard';

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [finishes, setFinishes] = useState<FinishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeStep, setActiveStep] = useState(0);
  const [configFilter, setConfigFilter] = useState<'ALL' | '1 BHK' | '2 BHK' | '3 BHK'>('ALL');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/projects'), api.get('/finishes')])
      .then(([projRes, finRes]) => {
        if (!active) return;
        setProjects(projRes.data.projects ?? []);
        setFinishes(finRes.data.finishes ?? []);
      })
      .catch(() => {
        if (active) {
          setError('Projects could not be loaded. Start the API and database, or open the sample studio directly.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allUnits = useMemo(
    () =>
      projects.flatMap((project) =>
        project.units.map((unit) => ({
          project,
          unit,
        }))
      ),
    [projects]
  );

  const filteredUnits = useMemo(() => {
    if (configFilter === 'ALL') return allUnits;
    return allUnits.filter((item) => item.unit.configuration === configFilter);
  }, [allUnits, configFilter]);

  const currentStep = ONBOARDING_STEPS[activeStep] ?? ONBOARDING_STEPS[0];
  const StepIcon = currentStep.icon;

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/studio" className="pill" style={{ textDecoration: 'none' }}>
          Open 3D studio
        </Link>
      </AccountHeader>

      <main className="page onboarding-page">
        {/* ==================== ONBOARDING HERO ==================== */}
        <section className="onboarding-hero">
          <div className="onboarding-hero-copy">
            <div className="eyebrow" style={{ color: '#e0c7a5' }}>
              Customer onboarding · HomeStudio 3D
            </div>
            <h1>Explore our residences and design your home before move-in.</h1>
            <p>
              Follow a guided 4-step journey from selecting your 1 BHK, 2 BHK, or 3 BHK apartment to previewing room
              finishes in real-time 3D and locking a clear Final Price.
            </p>
            <div className="onboarding-hero-actions">
              <a href="#residences" className="pill" style={{ textDecoration: 'none', background: '#fff', color: '#242522' }}>
                Browse apartments
              </a>
              <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
                Launch 3D Studio
              </Link>
              <Link
                to={hasToken ? dashboardPath : '/login?mode=register'}
                className="secondary onboarding-ghost-btn"
                style={{ textDecoration: 'none' }}
              >
                {hasToken ? 'Open workspace' : 'Create buyer / seller account'}
              </Link>
            </div>
          </div>

          <div className="onboarding-hero-stats" aria-label="Catalogue summary">
            <div className="onboarding-stat">
              <span>Published projects</span>
              <strong>{loading ? '—' : projects.length}</strong>
              <small>Verified communities</small>
            </div>
            <div className="onboarding-stat">
              <span>Apartment layouts</span>
              <strong>{loading ? '—' : allUnits.length}</strong>
              <small>1 BHK · 2 BHK · 3 BHK</small>
            </div>
            <div className="onboarding-stat">
              <span>Active finishes</span>
              <strong>{loading ? '—' : finishes.length}</strong>
              <small>Floors, walls &amp; kitchen</small>
            </div>
          </div>
        </section>

        {/* ==================== 4-STEP ONBOARDING JOURNEY ==================== */}
        <section className="onboarding-section" id="onboarding-steps" aria-labelledby="onboarding-steps-title">
          <div className="onboarding-section-head">
            <div>
              <div className="eyebrow">How onboarding works</div>
              <h2 id="onboarding-steps-title">Your 4-step journey from browsing to confirmation</h2>
            </div>
            <a href="#faq" className="secondary" style={{ textDecoration: 'none' }}>
              Read customer FAQ
            </a>
          </div>

          <div className="onboarding-steps-grid">
            {ONBOARDING_STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  className={`onboarding-step-card ${isActive ? 'active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveStep(idx)}
                >
                  <div className="onboarding-step-top">
                    <span className="onboarding-step-num">{item.step}</span>
                    <Icon size={17} aria-hidden="true" />
                  </div>
                  <strong>{item.title}</strong>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {isActive ? 'Selected step' : 'Click to inspect step'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="onboarding-step-detail">
            <div className="onboarding-step-detail-icon">
              <StepIcon size={20} />
            </div>
            <div className="onboarding-step-detail-body">
              <div className="eyebrow">Step {currentStep.step}</div>
              <h3>{currentStep.title}</h3>
              <p>{currentStep.summary}</p>
              <div className="onboarding-step-tip">
                <Sparkles size={14} aria-hidden="true" />
                <span>{currentStep.tip}</span>
              </div>
            </div>
            <div className="onboarding-step-detail-cta">
              {currentStep.actionTo ? (
                <Link to={currentStep.actionTo} className="primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {currentStep.actionLabel} <ArrowRight size={14} />
                </Link>
              ) : (
                <a href={currentStep.actionHref} className="primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {currentStep.actionLabel} <ArrowRight size={14} />
                </a>
              )}
            </div>
          </div>
        </section>

        {/* ==================== AVAILABLE RESIDENCES & UNITS ==================== */}
        <section className="onboarding-section" id="residences" aria-labelledby="residences-title">
          <div className="onboarding-section-head">
            <div>
              <div className="eyebrow">Step 01 · Choose your residence</div>
              <h2 id="residences-title">Explore properties &amp; apartment layouts</h2>
              <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
                Select an apartment below to launch its floor plan directly inside the interactive 3D Studio.
              </p>
            </div>
            <div className="admin-category-filters" role="group" aria-label="Filter units by configuration">
              {(['ALL', '1 BHK', '2 BHK', '3 BHK'] as const).map((cfg) => (
                <button
                  key={cfg}
                  type="button"
                  className={configFilter === cfg ? 'active' : ''}
                  onClick={() => setConfigFilter(cfg)}
                >
                  {cfg === 'ALL' ? `All (${allUnits.length})` : cfg}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="feature" style={{ borderColor: '#efc4c4', background: '#fff7f7', color: '#9c2b2b' }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid-cards">
              {[1, 2, 3].map((n) => (
                <div className="project-card" key={n}>
                  <p className="muted">Loading apartment layouts…</p>
                </div>
              ))}
            </div>
          ) : filteredUnits.length === 0 && !error ? (
            <div className="feature">
              <h3>No apartments match this filter</h3>
              <p className="muted">Try switching to All layouts or open the default 3D Studio sample.</p>
            </div>
          ) : (
            <div className="grid-cards onboarding-unit-grid">
              {filteredUnits.map(({ project, unit }) => {
                const rooms = ROOMS_BY_CONFIG[unit.configuration] ?? ROOMS_BY_CONFIG['2 BHK'];
                return (
                  <article className="project-card onboarding-unit-card" key={unit.id}>
                    <div className="onboarding-unit-banner">
                      <span className="onboarding-unit-badge">{unit.configuration}</span>
                      <span className="onboarding-unit-area">{unit.areaSqFt} sq. ft.</span>
                    </div>
                    <div className="eyebrow">{project.name}</div>
                    <h3 style={{ margin: '6px 0 4px' }}>
                      {unit.configuration} · {unit.name}
                    </h3>
                    <p className="muted" style={{ fontSize: 12, margin: '0 0 12px' }}>
                      {project.location}
                    </p>
                    <div className="onboarding-room-pills" aria-label="Included rooms">
                      {rooms.map((rm) => (
                        <span key={rm}>{rm}</span>
                      ))}
                    </div>
                    <div className="onboarding-unit-price">
                      <small className="muted">Starting Final Price</small>
                      <strong>{money(unit.basePricePaise)}</strong>
                      <small className="muted">Includes builder-standard finishes · taxes excluded</small>
                    </div>
                    <Link
                      to={`/studio?unitId=${unit.id}`}
                      className="primary onboarding-unit-cta"
                      style={{ textDecoration: 'none' }}
                    >
                      <Compass size={15} aria-hidden="true" />
                      Customize {unit.configuration} in 3D
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ==================== FINISH CATALOGUE PREVIEW ==================== */}
        {finishes.length > 0 && (
          <section className="onboarding-section" aria-labelledby="palette-preview-title">
            <div className="onboarding-section-head">
              <div>
                <div className="eyebrow">Step 02 · Material &amp; colour library</div>
                <h2 id="palette-preview-title">Curated finishes ready in the studio</h2>
                <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
                  Preview real shades from your live catalogue across every room surface.
                </p>
              </div>
              <Link to="/studio" className="secondary" style={{ textDecoration: 'none' }}>
                Try all {finishes.length} finishes
              </Link>
            </div>
            <FinishPalettePreview finishes={finishes} perCategory={6} />
          </section>
        )}

        {/* ==================== BUYER VS SELLER ONBOARDING ==================== */}
        <section className="onboarding-section" aria-labelledby="roles-guide-title">
          <div className="onboarding-section-head">
            <div>
              <div className="eyebrow">Account onboarding</div>
              <h2 id="roles-guide-title">Built for both Home Buyers &amp; Sellers</h2>
            </div>
            <Link to={hasToken ? dashboardPath : '/login'} className="secondary" style={{ textDecoration: 'none' }}>
              <UserPlus size={14} style={{ marginRight: 6, verticalAlign: '-2px' }} />
              {hasToken ? 'Go to my workspace' : 'Sign in or create account'}
            </Link>
          </div>
          <div className="onboarding-roles-grid">
            <article className="feature onboarding-role-card">
              <div className="eyebrow">For Home Buyers</div>
              <h3>Shape your apartment &amp; compare estimates</h3>
              <ul>
                <li>
                  <CheckCircle2 size={15} /> Switch layouts (1 BHK, 2 BHK, 3 BHK) and customize every room in 3D.
                </li>
                <li>
                  <CheckCircle2 size={15} /> Save multiple drafts, update them anytime, or clone copies.
                </li>
                <li>
                  <CheckCircle2 size={15} /> Generate read-only links to share your look with family.
                </li>
              </ul>
              <Link to="/login?mode=register&role=BUYER" className="primary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: 12 }}>
                Start as a Buyer
              </Link>
            </article>

            <article className="feature onboarding-role-card">
              <div className="eyebrow">For Sellers &amp; Advisors</div>
              <h3>Review buyer selections &amp; confirm orders</h3>
              <ul>
                <li>
                  <CheckCircle2 size={15} /> Sign up as a Seller and view assigned buyers in your Seller Workspace.
                </li>
                <li>
                  <CheckCircle2 size={15} /> Inspect room-by-room surface &amp; hex selections and Final Price totals.
                </li>
                <li>
                  <CheckCircle2 size={15} /> Confirm finalized buyer designs with a permanent audit trail.
                </li>
              </ul>
              <Link to="/login?mode=register&role=SALES_EXECUTIVE" className="secondary" style={{ textDecoration: 'none', display: 'inline-block', marginTop: 12 }}>
                Start as a Seller
              </Link>
            </article>
          </div>
        </section>

        {/* ==================== CUSTOMER FAQ ==================== */}
        <section className="onboarding-section" id="faq" aria-labelledby="faq-title">
          <div className="onboarding-section-head">
            <div>
              <div className="eyebrow">Need clarity?</div>
              <h2 id="faq-title">Frequently asked questions</h2>
            </div>
          </div>
          <div className="onboarding-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`feature onboarding-faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="onboarding-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <strong>{item.q}</strong>
                    <ChevronDown size={16} className={isOpen ? 'rotated' : ''} />
                  </button>
                  {isOpen && <p className="muted onboarding-faq-answer">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        {/* ==================== FINAL CTA ==================== */}
        <section className="onboarding-bottom-cta">
          <div>
            <div className="eyebrow" style={{ color: '#e0c7a5' }}>Ready to begin?</div>
            <h2>Step inside your future apartment in seconds.</h2>
            <p>Open the interactive 3D Studio now or create your free Buyer or Seller account.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/studio" className="pill" style={{ textDecoration: 'none', background: '#fff', color: '#242522' }}>
              Launch 3D Studio
            </Link>
            <Link to={hasToken ? '/profile' : '/login?mode=register'} className="secondary onboarding-ghost-btn" style={{ textDecoration: 'none' }}>
              {hasToken ? 'View my profile' : 'Create account'}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
