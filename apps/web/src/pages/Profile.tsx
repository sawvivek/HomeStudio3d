import { Link } from 'react-router-dom';
import AccountHeader, { dashboardForRole, useCurrentUser } from '../components/AccountHeader';

const roleContent = {
  BUYER: {
    label: 'Home buyer',
    description: 'Explore homes and shape a space that feels like yours.',
    workspaceLabel: 'Open buyer workspace',
  },
  SALES_EXECUTIVE: {
    label: 'Home advisor',
    description: 'Help buyers discover the right home for their next chapter.',
    workspaceLabel: 'Open seller workspace',
  },
  ADMIN: {
    label: 'Administrator',
    description: 'Manage the HomeStudio experience from your admin workspace.',
    workspaceLabel: 'Open admin console',
  },
} as const;

export default function Profile() {
  const { data: profile, isLoading, isError } = useCurrentUser();
  const backgroundClass = profile ? `profile-background-${profile.role.toLowerCase()}` : '';
  const content = profile ? roleContent[profile.role] : null;
  const initials = profile?.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <AccountHeader />
      <main className={`page profile-page ${backgroundClass}`}>
        <div className="profile-content">
          <div className="profile-intro">
            <div className="eyebrow">Your account</div>
            <h1 className="profile-title">A space that’s yours.</h1>
            {content && <p>{content.description}</p>}
          </div>
          {isLoading && <p className="profile-loading">Loading your profile…</p>}
          {isError && (
            <p className="profile-error" role="alert">
              Could not load your profile. Please sign in again.
            </p>
          )}
          {profile && content && (
            <section className="profile-card" aria-label="Profile details">
              <div className="profile-card-heading">
                <div className="profile-avatar" aria-hidden="true">{initials || 'HS'}</div>
                <div className="profile-identity">
                  <span className="profile-kicker">HomeStudio account</span>
                  <h2>{profile.name}</h2>
                  <p>{profile.email}</p>
                </div>
                <span className="profile-role-badge">{content.label}</span>
              </div>
              <div className="profile-account-type">
                <span>Account type</span>
                <strong>{content.label}</strong>
              </div>
              <div className="profile-actions">
                <Link
                  to={dashboardForRole[profile.role]}
                  className="primary profile-workspace-link"
                >
                  {content.workspaceLabel}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
