import { useState } from 'react';
import type { FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
type DemoAccount = {
  label: string;
  email: string;
};

const demoAccounts: DemoAccount[] = [
  { label: 'Buyer', email: 'buyer@homestudio.test' },
  { label: 'Sales', email: 'sales@homestudio.test' },
  { label: 'Admin', email: 'admin@homestudio.test' },
];

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('buyer@homestudio.test');
  const [password, setPassword] = useState('Demo@12345');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await api.post(
        mode === 'login' ? '/auth/login' : '/auth/register',
        mode === 'login' ? { email, password } : { name, email, password }
      );
      localStorage.setItem('hs_token', response.data.token);
      const role = response.data.user.role;
      navigate(role === 'ADMIN' ? '/admin' : role === 'SALES_EXECUTIVE' ? '/sales' : '/dashboard');
    } catch (requestError: unknown) {
      const responseData = isAxiosError(requestError) ? requestError.response?.data : undefined;
      setError(
        responseData?.message ??
          responseData?.error ??
          'Unable to continue. Check the API and database.'
      );
    } finally {
      setBusy(false);
    }
  }

  function chooseDemoAccount(account: DemoAccount) {
    setEmail(account.email);
    setPassword('Demo@12345');
    setError('');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <Link to="/" className="muted">Back to home</Link>
      </header>
      <form className="form-wrap" onSubmit={submit}>
        <div className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create your account'}</div>
        <h2 style={{ fontFamily: 'Georgia,serif', fontWeight: 500, fontSize: 34 }}>
          {mode === 'login' ? 'Sign in to your studio' : 'Join HomeStudio 3D'}
        </h2>
        <p className="muted" style={{ fontSize: 13 }}>
          Explore your future home and make your finish selections.
        </p>
        {mode === 'register' && (
          <>
            <label htmlFor="auth-name">Full name</label>
            <input id="auth-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} required />
          </>
        )}
        <label htmlFor="auth-email">Email</label>
        <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={10}
          required
        />
        <button className="primary" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create buyer account'}
        </button>
        {error && <p role="alert" style={{ color: '#b33', fontSize: 12 }}>{error}</p>}
        {mode === 'login' && import.meta.env.DEV && (
          <section aria-label="Local demo accounts" style={{ marginTop: 18 }}>
            <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Local demo accounts · password Demo@12345</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {demoAccounts.map((account) => (
                <button
                  type="button"
                  className="secondary"
                  key={account.email}
                  onClick={() => chooseDemoAccount(account)}
                >
                  Use {account.label}
                </button>
              ))}
            </div>
          </section>
        )}
        <p className="muted" style={{ fontSize: 12, marginTop: 18 }}>
          {mode === 'login' ? 'New to HomeStudio?' : 'Already registered?'}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </form>
    </div>
  );
}
