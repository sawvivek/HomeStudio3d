import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const roleParam = searchParams.get('role');
  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : '';

  const [mode, setMode] = useState<'login' | 'register'>(modeParam);
  const [loginRole, setLoginRole] = useState<UserRole>(
    roleParam === 'ADMIN' || roleParam === 'SALES_EXECUTIVE' || roleParam === 'BUYER' ? roleParam : 'BUYER'
  );
  const [registerRole, setRegisterRole] = useState<SignupRole>(
    roleParam === 'SALES_EXECUTIVE' ? 'SALES_EXECUTIVE' : 'BUYER'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setMode(modeParam);
    if (roleParam === 'SALES_EXECUTIVE') {
      setLoginRole('SALES_EXECUTIVE');
      setRegisterRole('SALES_EXECUTIVE');
    } else if (roleParam === 'ADMIN') {
      setLoginRole('ADMIN');
    } else if (roleParam === 'BUYER') {
      setLoginRole('BUYER');
      setRegisterRole('BUYER');
    }
  }, [modeParam, roleParam]);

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
      navigate(safeRedirect || (role === 'ADMIN' ? '/admin' : role === 'SALES_EXECUTIVE' ? '/sales' : '/dashboard'));
    } catch (requestError: unknown) {
      const axiosError = isAxiosError(requestError) ? requestError : undefined;
      const responseData = axiosError?.response?.data;
      setError(
        (!axiosError?.response && axiosError
          ? 'Unable to reach the API. Make sure the API server is running and its database is connected.'
          : undefined) ??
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
    <div className="app-shell auth-app-shell">
      <header className="topbar auth-topbar">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          HOME<span>STUDIO</span> 3D
        </Link>
        <Link to="/" className="auth-home-link">Back to home</Link>
      </header>
      <main className="auth-layout">
        <section className="auth-visual" aria-label="A bright, contemporary living room">
          <div className="auth-visual-shade" />
          <div className="auth-visual-copy">
            <span className="auth-visual-kicker">A HOME THAT FEELS LIKE YOU</span>
            <h2>Make room for the life you imagine.</h2>
            <p>Explore thoughtful spaces, choose every detail, and bring your future home to life.</p>
            <div className="auth-visual-note"><span /> Designed around the way you live</div>
          </div>
        </section>

        <section className="auth-form-panel">
          <form className="auth-form" onSubmit={submit}>
            <div className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create your account'}</div>
            <h1 className="auth-title">
              {mode === 'login' ? 'Sign in to your studio' : 'Join HomeStudio 3D'}
            </h1>
            <p className="auth-description">
              {mode === 'login'
                ? 'Choose how you want to sign in: Buyer, Seller, or Admin.'
                : 'Select whether you are joining as a Buyer or a Seller.'}
            </p>

            <div className="auth-role-group">
              <span className="auth-field-label" id="auth-role-label">
                {mode === 'login' ? 'Sign in as' : 'Account type'}
              </span>
              <div className="role-tabs" role="tablist" aria-labelledby="auth-role-label">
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
            </div>

            {mode === 'register' && (
              <>
                <label className="auth-field-label" htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  required
                />
              </>
            )}
            <label className="auth-field-label" htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <label className="auth-field-label" htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={10}
              required
            />
            <button className="primary auth-submit" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'login'
                  ? `Sign in as ${activeLoginLabel}`
                  : `Create ${activeSignupLabel.toLowerCase()} account`}
            </button>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {mode === 'login' && import.meta.env.DEV && (
              <section className="auth-demo" aria-label="Local demo accounts">
                <p>Local demo accounts <span>· password Demo@12345</span></p>
                <div className="auth-demo-actions">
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
            <p className="auth-switch">
              {mode === 'login' ? 'New to HomeStudio?' : 'Already registered?'}{' '}
              <button type="button" className="link-button" onClick={toggleMode}>
                {mode === 'login' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
          </form>
        </section>
      </main>
    </div>
  );
}
