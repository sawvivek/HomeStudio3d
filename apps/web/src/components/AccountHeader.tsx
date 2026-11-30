import type { ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('hs_token'));

  const dashboardPath = user ? dashboardForRole[user.role] : '/dashboard';

  function signOut() {
    localStorage.removeItem('hs_token');
    queryClient.clear();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
        HOME<span>STUDIO</span> 3D
      </Link>
      <nav aria-label="Account navigation" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {children}
        {hasToken ? (
          <>
            {location.pathname !== dashboardPath && (
              <Link to={dashboardPath} className="secondary" style={{ textDecoration: 'none' }}>
                Dashboard
              </Link>
            )}
            {location.pathname !== '/designs' && (
              <Link to="/designs" className="secondary" style={{ textDecoration: 'none' }}>
                My designs
              </Link>
            )}
            {location.pathname !== '/profile' && (
              <Link to="/profile" className="secondary" style={{ textDecoration: 'none' }}>
                {user?.name ? `${user.name.split(' ')[0]} · Profile` : 'My profile'}
              </Link>
            )}
            <button type="button" className="secondary" onClick={signOut}>
              Sign out
            </button>
          </>
        ) : (
          <Link to="/login" className="secondary" style={{ textDecoration: 'none' }}>
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
