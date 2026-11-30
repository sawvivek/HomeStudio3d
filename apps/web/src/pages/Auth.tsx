import { useState } from 'react';
import type { FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

type UserRole = 'BUYER' | 'SALES_EXECUTIVE' | 'ADMIN';
type SignupRole = 'BUYER' | 'SALES_EXECUTIVE';

type RoleOption<T extends UserRole = UserRole> = {
  role: T;
  label: string;
  demoEmail: string;
};

const LOGIN_ROLES: RoleOption<UserRole>[] = [
  { role: 'BUYER', label: 'Buyer', demoEmail: 'buyer@homestudio.test' },
  { role: 'SALES_EXECUTIVE', label: 'Seller', demoEmail: 'sales@homestudio.test' },
  { role: 'ADMIN', label: 'Admin', demoEmail: 'admin@homestudio.test' },
];

const SIGNUP_ROLES: RoleOption<SignupRole>[] = [
  { role: 'BUYER', label: 'Buyer', demoEmail: 'buyer@homestudio.test' },
  { role: 'SALES_EXECUTIVE', label: 'Seller', demoEmail: 'sales@homestudio.test' },
];

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginRole, setLoginRole] = useState<UserRole>('BUYER');
  const [registerRole, setRegisterRole] = useState<SignupRole>('BUYER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const activeLoginLabel = LOGIN_ROLES.find((r) => r.role === loginRole)?.label ?? 'Buyer';
  const activeSignupLabel = SIGNUP_ROLES.find((r) => r.role === registerRole)?.label ?? 'Buyer';

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const response = await api.post(
        mode === 'login' ? '/auth/login' : '/auth/register',
        mode === 'login'
          ? { email, password, role: loginRole }
          : { name, email, password, role: registerRole }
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

  function chooseDemoAccount(account: RoleOption) {
    setLoginRole(account.role);
    setEmail(account.demoEmail);
    setPassword('Demo@12345');
    setError('');
  }

  function toggleMode() {
    const nextMode = mode === 'login' ? 'register' : 'login';
    if (nextMode === 'register' && LOGIN_ROLES.some((r) => r.demoEmail === email)) {
      setEmail('');
      setPassword('');
    }
    setMode(nextMode);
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
          {mode === 'login'
            ? 'Choose how you want to sign in: Buyer, Seller, or Admin.'
            : 'Select whether you are joining as a Buyer or a Seller.'}
        </p>

        <label>{mode === 'login' ? 'Sign in as' : 'Account type'}</label>
        <div className="role-tabs" role="tablist" aria-label={mode === 'login' ? 'Sign in role' : 'Account type'}>
          {(mode === 'login' ? LOGIN_ROLES : SIGNUP_ROLES).map((option) => {
            const isSelected = mode === 'login' ? loginRole === option.role : registerRole === option.role;
            return (
              <button
                key={option.role}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`role-tab ${isSelected ? 'active' : ''}`}
                onClick={() => {
                  if (mode === 'login') setLoginRole(option.role);
                  else setRegisterRole(option.role as SignupRole);
                  setError('');
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>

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
          {busy
            ? 'Please wait…'
            : mode === 'login'
              ? `Sign in as ${activeLoginLabel}`
              : `Create ${activeSignupLabel.toLowerCase()} account`}
        </button>
        {error && <p role="alert" style={{ color: '#b33', fontSize: 12 }}>{error}</p>}
        {mode === 'login' && import.meta.env.DEV && (
          <section aria-label="Local demo accounts" style={{ marginTop: 18 }}>
            <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Local demo accounts · password Demo@12345</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {LOGIN_ROLES.map((account) => (
                <button
                  type="button"
                  className="secondary"
                  key={account.demoEmail}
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
          <button type="button" className="link-button" onClick={toggleMode}>
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </form>
    </div>
  );
}
