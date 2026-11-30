import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AccountHeader from '../components/AccountHeader';
import { api } from '../lib/api';

type UserProfile = {
  name: string;
  email: string;
  role: 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';
};

const dashboardForRole: Record<UserProfile['role'], string> = {
  BUYER: '/dashboard',
  SALES_EXECUTIVE: '/sales',
  ADMIN: '/admin',
};

export default function Profile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/me')
      .then((response) => setProfile(response.data.user))
      .catch(() => setError('Could not load your profile. Please sign in again.'));
  }, []);

  return (
    <div className="app-shell">
      <AccountHeader />
      <main className="page">
        <div className="eyebrow">Account</div>
        <h1 style={{ fontFamily: 'Georgia,serif', fontWeight: 500 }}>My profile</h1>
        {error && <p role="alert" style={{ color: '#a33' }}>{error}</p>}
        {profile && (
          <section className="feature" aria-label="Profile details" style={{ maxWidth: 560 }}>
            <h2>{profile.name}</h2>
            <p className="muted">{profile.email}</p>
            <p>
              <strong>Account type:</strong> {profile.role.replace('_', ' ')}
            </p>
            <Link to={dashboardForRole[profile.role]} className="primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
              Open my dashboard
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
