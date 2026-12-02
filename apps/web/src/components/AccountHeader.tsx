import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const navigationRef = useRef<HTMLElement>(null);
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

  function closeMenu() {
    setMenuOpen(false);
    menuToggleRef.current?.focus();
  }

  function keepKeyboardFocusInMenu(event: ReactKeyboardEvent<HTMLElement>) {
    if (!menuOpen || event.key !== 'Tab') return;
    const links = Array.from(
      navigationRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []
    );
    const lastLink = links.at(-1);
    if (event.shiftKey && document.activeElement === menuToggleRef.current) {
      event.preventDefault();
      lastLink?.focus();
    } else if (!event.shiftKey && document.activeElement === lastLink) {
      event.preventDefault();
      menuToggleRef.current?.focus();
    }
  }

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  function signOut() {
    localStorage.removeItem('hs_token');
    queryClient.clear();
    navigate('/login', { replace: true });
  }

  return (
    <header
      className={`topbar account-topbar ${menuOpen ? 'menu-open' : ''}`}
      onKeyDown={keepKeyboardFocusInMenu}
    >
      <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }} onClick={closeMenu}>
        HOME<span>STUDIO</span> 3D
      </Link>
      <button
        ref={menuToggleRef}
        type="button"
        className="account-menu-toggle"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="account-navigation"
        onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
      >
        {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>
      {menuOpen && (
        <button
          type="button"
          className="account-menu-backdrop"
          aria-label="Close navigation menu"
          tabIndex={-1}
          onClick={closeMenu}
        />
      )}
      <nav
        ref={navigationRef}
        id="account-navigation"
        className={`account-navigation ${menuOpen ? 'open' : ''}`}
        aria-label="Account navigation"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a, button')) closeMenu();
        }}
      >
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
          {hasToken ? (
            <>
              <NavLink to="/profile" className={({ isActive }) => `account-profile-link ${isActive ? 'active' : ''}`}>
                Profile
              </NavLink>
              <button type="button" className="account-signout" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              {children}
              <Link to="/login" className="account-signin">
                Sign in
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
