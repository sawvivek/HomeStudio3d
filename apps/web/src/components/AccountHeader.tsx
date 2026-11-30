import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';

export default function AccountHeader({ children }: { children?: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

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
      <nav aria-label="Account navigation" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        {children}
        <Link to="/profile" className="secondary" style={{ textDecoration: 'none' }}>
          My profile
        </Link>
        <button type="button" className="secondary" onClick={signOut}>
          Sign out
        </button>
      </nav>
    </header>
  );
}
