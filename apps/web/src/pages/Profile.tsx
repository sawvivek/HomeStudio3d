import { Link } from 'react-router-dom';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';

export default function Profile() {
  const { data: profile, isLoading, isError } = useCurrentUser();

  return (
    <div className="app-shell">
      <AccountHeader>
        <Link to="/studio" className="pill" style={{ textDecoration: 'none' }}>
          Open 3D studio
        </Link>
      </AccountHeader>
      <main className="page">
        <div className="eyebrow">Account</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>My profile</h1>
        {isLoading && <p className="muted">Loading profile…</p>}
        {isError && (
          <p role="alert" style={{ color: '#a33' }}>
            Could not load your profile. Please sign in again.
          </p>
        )}
        {profile && (
          <section className="feature" aria-label="Profile details" style={{ maxWidth: 580 }}>
            <h2 style={{ marginTop: 0 }}>{profile.name}</h2>
            <p className="muted" style={{ marginBottom: 12 }}>
              {profile.email}
            </p>
            <p style={{ marginBottom: 18 }}>
              <strong>Account type:</strong> {profile.role.replace('_', ' ')}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link
                to={dashboardForRole[profile.role]}
                className="primary"
                style={{ display: 'inline-block', textDecoration: 'none' }}
              >
                Open my dashboard
              </Link>
              <Link
                to="/designs"
                className="secondary"
                style={{ display: 'inline-block', textDecoration: 'none' }}
              >
                My saved designs
              </Link>
              <Link
                to="/studio"
                className="secondary"
                style={{ display: 'inline-block', textDecoration: 'none' }}
              >
                Open 3D Studio
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
