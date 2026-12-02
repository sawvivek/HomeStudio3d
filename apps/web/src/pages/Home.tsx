import { useState } from 'react';
import { Link } from 'react-router-dom';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';

export default function Home() {
  const [finishMood, setFinishMood] = useState<'warm' | 'sage' | 'stone'>('warm');
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));
  const { data: currentUser } = useCurrentUser();
  const dashboardPath = currentUser ? dashboardForRole[currentUser.role] : '/dashboard';
  const rolePresentation = currentUser?.role === 'ADMIN'
    ? {
        eyebrow: 'YOUR DESIGN PLATFORM, IN SYNC',
        title: <>Shape better spaces.<br />Keep every detail clear.</>,
        description: 'Manage projects, finish choices, and team access from one place.',
        imageLabel: 'ADMIN VIEW · DESIGN CATALOGUE',
        imageAlt: 'Contemporary apartment interior preview for managing the finish catalogue',
      }
    : currentUser?.role === 'SALES_EXECUTIVE'
      ? {
          eyebrow: 'DESIGN WITH YOUR CLIENTS',
          title: <>Guide every choice.<br />See it come together.</>,
          description: 'Review assigned buyer designs, confirm finish selections, and help each home feel personal.',
          imageLabel: 'SELLER VIEW · CLIENT PREVIEW',
          imageAlt: 'Contemporary apartment interior preview for reviewing client finish choices',
        }
      : currentUser?.role === 'BUYER'
        ? {
            eyebrow: 'YOUR HOME, YOUR WAY',
            title: <>Make space for<br />what feels like you.</>,
            description: 'Explore your apartment in 3D, personalize finishes room by room, and keep an eye on the indicative price.',
            imageLabel: 'BUYER VIEW · ROOM PREVIEW',
            imageAlt: 'Sunlit contemporary living room with a calm neutral finish palette',
          }
        : {
            eyebrow: 'A NEW WAY TO CHOOSE YOUR HOME',
            title: <>Your future home.<br />Designed your way.</>,
            description: 'Explore your apartment in 3D, personalize the finishes room by room, and see your final indicative price update live.',
            imageLabel: 'INTERIOR PREVIEW',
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
      <main>
        <section className={`hero home-hero role-${currentUser?.role.toLowerCase() ?? 'guest'}`}>
          <div>
            <div className="eyebrow">{rolePresentation.eyebrow}</div>
            <h1>{rolePresentation.title}</h1>
            <p>{rolePresentation.description}</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
              <Link className="pill" to="/projects" style={{ textDecoration: 'none' }}>
                Explore homes
              </Link>
              <Link className="secondary" to="/studio" style={{ textDecoration: 'none' }}>
                Experience 3D
              </Link>
              {hasToken ? (
                <>
                  <Link className="secondary" to={dashboardPath} style={{ textDecoration: 'none' }}>
                    Open dashboard
                  </Link>
                  <Link className="secondary" to="/profile" style={{ textDecoration: 'none' }}>
                    My profile
                  </Link>
                </>
              ) : (
                <Link className="secondary" to="/login" style={{ textDecoration: 'none' }}>
                  Account & Dashboard
                </Link>
              )}
            </div>
          </div>
          <section className={`hero-art mood-${finishMood} role-${currentUser?.role.toLowerCase() ?? 'guest'}`} aria-label="Interior finish preview">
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
        <section id="how-it-works" className="feature-row">
          <article className="feature">
            <h3>Explore every room</h3>
            <p>Move around a real-time 3D apartment and see the layout from different angles.</p>
          </article>
          <article className="feature">
            <h3>Make it yours</h3>
            <p>Try floor, wall and kitchen finishes and see your choices update instantly.</p>
          </article>
          <article className="feature">
            <h3>Know the price</h3>
            <p>See the final indicative price update live while you customize your future home.</p>
          </article>
        </section>
        <section id="for-builders" className="feature-row">
          <article className="feature">
            <h3>For homebuyers</h3>
            <p>Make confident finish decisions before your apartment is ready.</p>
          </article>
          <article className="feature">
            <h3>For builders</h3>
            <p>Manage a consistent catalogue and review customer selections.</p>
          </article>
          <article className="feature">
            <h3>Transparent decisions</h3>
            <p>See one clear final price while exploring the home.</p>
          </article>
        </section>
      </main>
    </div>
  );
}
