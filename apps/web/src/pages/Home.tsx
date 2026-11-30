import { Link } from 'react-router-dom';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';

export default function Home() {
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));
  const { data: currentUser } = useCurrentUser();
  const dashboardPath = currentUser ? dashboardForRole[currentUser.role] : '/dashboard';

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
        <section className="hero">
          <div>
            <div className="eyebrow">A new way to choose your home</div>
            <h1>
              Your future home.
              <br />
              Designed your way.
            </h1>
            <p>
              Explore your apartment in 3D, personalize the finishes room by room, and see your final indicative price
              update live.
            </p>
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
          <div className="hero-art" aria-label="Abstract warm modern apartment interior" />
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
