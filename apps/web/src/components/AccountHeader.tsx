import type { ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export type MeUser = {
  id: string;
  name: string;
  email: string;
  role: 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';
};

export const dashboardForRole: Record<MeUser['role'], string> = {
  BUYER: '/dashboard',
  SALES_EXECUTIVE: '/sales',
  ADMIN: '/admin',
};

export function useCurrentUser() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('hs_token') : null;
  return useQuery<MeUser | null>({
    queryKey: ['me', token],
    queryFn: async () => {
      if (!token) return null;
      const res = await api.get('/auth/me');
      return res.data.user as MeUser;
    },
    enabled: Boolean(token),
    staleTime: 60_000,
    retry: false,
  });
}

export default function AccountHeader({ children }: { children?: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));

  const dashboardPath = user ? dashboardForRole[user.role] : '/dashboard';
  const dashboardLabel = user?.role === 'ADMIN'
    ? 'Admin console'
    : user?.role === 'SALES_EXECUTIVE'
      ? 'Seller workspace'
      : 'Buyer workspace';

  function signOut() {
    localStorage.removeItem('hs_token');
    queryClient.clear();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar account-topbar">
      <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
        HOME<span>STUDIO</span> 3D
      </Link>
      <nav className="account-navigation" aria-label="Account navigation">
        <div className="account-nav-links">
          <NavLink to="/" end className={({ isActive }) => `account-nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          {hasToken && user && (
            <>
              <NavLink to={dashboardPath} end className={({ isActive }) => `account-nav-link ${isActive ? 'active' : ''}`}>
                {dashboardLabel}
              </NavLink>
              {user.role === 'BUYER' && (
                <NavLink to="/designs" className={({ isActive }) => `account-nav-link ${isActive ? 'active' : ''}`}>
                  My designs
                </NavLink>
              )}
            </>
          )}
        </div>
        <div className="account-nav-actions">
          {children}
          {hasToken ? (
            <>
              <NavLink to="/profile" className={({ isActive }) => `account-profile-link ${isActive ? 'active' : ''}`}>
                {user?.name ? user.name.split(' ')[0] : 'Profile'}
              </NavLink>
              {user && (
                <span className={`account-role-badge ${user.role.toLowerCase()}`}>
                  {user.role === 'SALES_EXECUTIVE' ? 'Seller' : user.role === 'ADMIN' ? 'Admin' : 'Buyer'}
                </span>
              )}
              <button type="button" className="account-signout" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <Link to="/login" className="account-signin">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
