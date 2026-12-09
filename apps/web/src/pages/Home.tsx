import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Mail } from 'lucide-react';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';
import { api } from '../lib/api';
import { formatInrFromPaise, type ProjectItem } from '../lib/catalog';

const STEPS = [
  {
    num: '01',
    title: 'Pick your apartment',
    description: 'Browse verified residential projects and choose a 1 BHK, 2 BHK, or 3 BHK layout.',
  },
  {
    num: '02',
    title: 'Customize in real-time 3D',
    description:
      'Preview flooring, wall paints, and kitchen finishes in Dollhouse or Walkthrough view as Final Price updates live.',
  },
  {
    num: '03',
    title: 'Save, share & confirm',
    description:
      'Save drafts to your workspace, share read-only links with family, and confirm with your Home Advisor.',
  },
];

const QUICK_FAQS = [
  {
    q: 'Can I explore the 3D Studio before creating an account?',
    a: 'Yes. Open any apartment layout in the 3D Studio right away, and sign up as a Buyer whenever you want to save designs.',
  },
  {
    q: 'How does Final Price update?',
    a: 'Builder-standard finishes are included in the unit base price. Upgrading any room surface adds only the upgrade difference live.',
  },
  {
    q: 'How do Buyers and Sellers collaborate?',
    a: 'Buyers save and share draft configurations, while Sellers review assigned buyers on the Seller Workspace to confirm final orders.',
  },
];

export default function Home() {
  const [finishMood, setFinishMood] = useState<'warm' | 'sage' | 'stone'>('warm');
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));
  const { data: currentUser } = useCurrentUser();
  const dashboardPath = currentUser ? dashboardForRole[currentUser.role] : '/dashboard';

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get('/projects')
      .then((res) => {
        if (active) setProjects(res.data.projects ?? []);
      })
      .catch(() => {
        // Non-blocking: Studio and Explore routes work independently.
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredUnits = useMemo(
    () => projects.flatMap((project) => project.units.map((unit) => ({ project, unit }))).slice(0, 3),
    [projects]
  );

  const rolePresentation =
    currentUser?.role === 'ADMIN'
      ? {
          eyebrow: 'YOUR DESIGN PLATFORM, IN SYNC',
          title: (
            <>
              Shape better spaces.
              <br />
              Keep every detail clear.
            </>
          ),
          description: 'Manage projects, finish choices, unit pricing, and team access from your Admin Console.',
          imageLabel: 'ADMIN VIEW · DESIGN CATALOGUE',
          imageAlt: 'Contemporary apartment interior preview for managing the finish catalogue',
        }
      : currentUser?.role === 'SALES_EXECUTIVE'
        ? {
            eyebrow: 'DESIGN WITH YOUR CLIENTS',
            title: (
              <>
                Guide every choice.
                <br />
                See it come together.
              </>
            ),
            description: 'Review assigned buyer designs and confirm finalized apartment finishes in one workspace.',
            imageLabel: 'SELLER VIEW · CLIENT PREVIEW',
            imageAlt: 'Contemporary apartment interior preview for reviewing client finish choices',
          }
        : {
            eyebrow: '3D APARTMENT VISUALIZATION & CUSTOMIZATION',
            title: (
              <>
                Your future home.
                <br />
                Designed your way.
              </>
            ),
            description:
              'Choose an apartment layout, customize floors, walls, and kitchens in real-time 3D, and track your live Final Price.',
            imageLabel: 'INTERIOR PREVIEW · 3D STUDIO',
            imageAlt: 'Sunlit contemporary living room with a calm neutral finish palette',
          };

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/projects" className="secondary" style={{ textDecoration: 'none' }}>
          Explore homes
        </Link>
        <Link className="pill" to="/studio" style={{ textDecoration: 'none' }}>
          Try 3D studio
        </Link>
      </AccountHeader>

      <main className="landing-main">
        {/* 1. HERO */}
        <section className={`hero home-hero landing-container role-${currentUser?.role.toLowerCase() ?? 'guest'}`}>
          <div>
            <div className="eyebrow">{rolePresentation.eyebrow}</div>
            <h1>{rolePresentation.title}</h1>
            <p>{rolePresentation.description}</p>
            <div className="landing-cta-row">
              <Link className="pill inline-action-link" to="/projects">
                Explore homes &amp; onboarding
              </Link>
              <Link className="secondary inline-action-link" to="/studio">
                Try 3D studio
              </Link>
              <Link
                className="secondary inline-action-link"
                to={hasToken ? dashboardPath : '/login?mode=register&role=BUYER'}
              >
                {hasToken ? 'Open workspace' : 'Create account'}
              </Link>
            </div>
          </div>

          <section
            className={`hero-art mood-${finishMood} role-${currentUser?.role.toLowerCase() ?? 'guest'}`}
            aria-label="Interior finish preview"
          >
            <img src="/auth-living-room.png" alt={rolePresentation.imageAlt} />
            <div className="hero-art-caption">
              <span className="hero-art-kicker">{rolePresentation.imageLabel}</span>
              <strong>Find the feeling of home.</strong>
              <span className="hero-art-hint">Choose a finish mood to preview the space.</span>
              <div className="hero-mood-picker" role="group" aria-label="Preview finish mood">
                {([
                  ['warm', 'Warm'],
                  ['sage', 'Sage'],
                  ['stone', 'Stone'],
                ] as const).map(([mood, label]) => (
                  <button
                    type="button"
                    key={mood}
                    className={`hero-mood-option ${finishMood === mood ? 'active' : ''}`}
                    aria-pressed={finishMood === mood}
                    onClick={() => setFinishMood(mood)}
                  >
                    <span className={`hero-mood-swatch ${mood}`} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </section>

        {/* 2. HOW IT WORKS */}
        <section id="how-it-works" className="landing-section landing-container">
          <div className="landing-section-head">
            <div>
              <div className="eyebrow">How it works</div>
              <h2>Three simple steps to personalize your home</h2>
            </div>
            <Link to="/projects#onboarding-steps" className="secondary inline-action-link">
              Detailed onboarding guide
            </Link>
          </div>
          <div className="landing-steps-grid">
            {STEPS.map((s) => (
              <article className="feature landing-step-card" key={s.num}>
                <div className="eyebrow">Step {s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 3. FEATURED APARTMENTS */}
        {featuredUnits.length > 0 && (
          <section className="landing-section landing-container" aria-labelledby="featured-homes-title">
            <div className="landing-section-head">
              <div>
                <div className="eyebrow">Start customizing</div>
                <h2 id="featured-homes-title">Choose an apartment to open in 3D</h2>
              </div>
              <Link to="/projects" className="secondary inline-action-link">
                <span>View all residences</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="landing-units-grid">
              {featuredUnits.map(({ project, unit }) => (
                <article className="project-card landing-unit-card" key={unit.id}>
                  <div className="landing-unit-meta">
                    <span className="landing-unit-tag">{unit.configuration}</span>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {unit.areaSqFt} sq. ft.
                    </span>
                  </div>
                  <div className="eyebrow">{project.name}</div>
                  <h3>
                    {unit.configuration} · {unit.name}
                  </h3>
                  <p className="muted">{project.location}</p>
                  <div className="landing-unit-bottom">
                    <div>
                      <small className="muted">Starting Final Price</small>
                      <strong>{formatInrFromPaise(unit.basePricePaise)}</strong>
                    </div>
                    <Link to={`/studio?unitId=${unit.id}`} className="primary inline-action-link">
                      Customize {unit.configuration}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 4. FAQ & CUSTOMER SUPPORT */}
        <section id="support" className="landing-section landing-container">
          <div className="landing-section-head">
            <div>
              <div className="eyebrow">FAQ &amp; support</div>
              <h2>Quick answers &amp; onboarding assistance</h2>
            </div>
          </div>

          <div className="landing-support-grid">
            <div className="onboarding-faq-list">
              {QUICK_FAQS.map((item, idx) => {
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

            <aside className="feature landing-contact-card">
              <div className="eyebrow">Customer support</div>
              <h3>Need help getting started?</h3>
              <p className="muted">
                Reach our onboarding team or create a free Buyer or Seller account to begin.
              </p>
              <div className="landing-contact-actions">
                <a href="mailto:support@homestudio3d.app" className="secondary inline-action-link">
                  <Mail size={14} aria-hidden="true" />
                  <span>support@homestudio3d.app</span>
                </a>
                <div className="landing-contact-buttons">
                  <Link to="/login?mode=register&role=BUYER" className="primary inline-action-link">
                    Buyer Sign Up
                  </Link>
                  <Link to="/login?mode=register&role=SALES_EXECUTIVE" className="secondary inline-action-link">
                    Seller Sign Up
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="landing-footer landing-container">
          <div className="brand">
            HOME<span>STUDIO</span> 3D
          </div>
          <div className="landing-footer-links">
            <Link to="/projects">Residences &amp; Onboarding</Link>
            <Link to="/studio">3D Studio</Link>
            <Link to="/login?mode=register">Create Account</Link>
            <Link to="/login">Sign In</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
