import React, { useEffect, useRef, useState } from 'react';
import { postJSON } from '../api';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function validateEmail(value) {
  const trimmed = value.trim();
  if (!trimmed) return 'Email is required.';
  if (trimmed.length > 160 || !EMAIL_RE.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return '';
}

function validateSignupPassword(value) {
  if (!value) return 'Password is required.';
  if (value.length < 8 || value.length > 128) {
    return 'Password must be between 8 and 128 characters.';
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Include at least one letter and one number.';
  }
  return '';
}

function BrandPanel({ heading, description }) {
  return (
    <div className="auth-brand-panel">
      <div className="auth-brand-badge">
        <span className="auth-btc-mark" aria-hidden="true">₿</span>
        <span>NeuralQuant</span>
      </div>

      <div className="auth-brand-copy">
        <h2 className="auth-brand-heading">{heading}</h2>
        <p className="auth-brand-desc">{description}</p>
      </div>

      <ul className="auth-brand-points">
        <li>
          <span className="auth-point-dot" aria-hidden="true" />
          <span>5 forecasting models &amp; weighted ensemble</span>
        </li>
        <li>
          <span className="auth-point-dot" aria-hidden="true" />
          <span>Historical BTC-USD &amp; CSV dataset analysis</span>
        </li>
      </ul>
    </div>
  );
}

export default function AuthScreen({
  mode,
  onSwitchMode,
  darkMode,
  onToggleTheme,
  onAuthenticated,
  onBack,
}) {
  const [busy, setBusy] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginErrors, setLoginErrors] = useState({});
  const [loginStatus, setLoginStatus] = useState(null);

  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [signupErrors, setSignupErrors] = useState({});
  const [signupStatus, setSignupStatus] = useState(null);

  const loginEmailRef = useRef(null);
  const signupEmailRef = useRef(null);
  const previousMode = useRef(mode);

  const isLogin = mode === 'login';

  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    setLoginPassword('');
    setSignupPassword('');
    setConfirmPassword('');
    setShowLoginPass(false);
    setShowSignupPass(false);
    setShowConfirmPass(false);
    setLoginErrors({});
    setSignupErrors({});
    setLoginStatus(null);
    setSignupStatus(null);

    const target = isLogin ? loginEmailRef.current : signupEmailRef.current;
    target?.focus({ preventScroll: true });
  }, [mode, isLogin]);

  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const emailErr = validateEmail(loginEmail);
    const passwordErr = loginPassword ? '' : 'Password is required.';
    if (emailErr || passwordErr) {
      setLoginErrors({ email: emailErr, password: passwordErr });
      setLoginStatus(null);
      return;
    }

    setBusy(true);
    setLoginErrors({});
    setLoginStatus(null);

    try {
      const data = await postJSON('/api/auth/login', {
        email: loginEmail.trim(),
        password: loginPassword,
        remember_me: rememberMe,
      });
      setLoginPassword('');
      onAuthenticated(data.user);
    } catch (error) {
      setLoginStatus({ error: true, message: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSignupSubmit(event) {
    event.preventDefault();
    if (busy) return;

    const emailErr = validateEmail(signupEmail);
    const passwordErr = validateSignupPassword(signupPassword);
    let confirmErr = '';
    if (!confirmPassword) {
      confirmErr = 'Confirm your password.';
    } else if (confirmPassword !== signupPassword) {
      confirmErr = 'Passwords do not match.';
    }

    if (emailErr || passwordErr || confirmErr) {
      setSignupErrors({
        email: emailErr,
        password: passwordErr,
        confirmPassword: confirmErr,
      });
      setSignupStatus(null);
      return;
    }

    setBusy(true);
    setSignupErrors({});
    setSignupStatus(null);

    try {
      const data = await postJSON('/api/auth/signup', {
        email: signupEmail.trim(),
        password: signupPassword,
        confirm_password: confirmPassword,
      });
      setSignupPassword('');
      setConfirmPassword('');
      onAuthenticated(data.user);
    } catch (error) {
      setSignupStatus({ error: true, message: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-viewport">
      <div className="auth-top-utility">
        <div className="auth-top-left">
          {onBack && (
            <button
              type="button"
              className="nq-btn-outline auth-back-btn"
              onClick={onBack}
              disabled={busy}
            >
              ← Dashboard
            </button>
          )}
          <div className="auth-top-brand">
            <span className="auth-top-brand-dot" aria-hidden="true">₿</span>
            <span>NeuralQuant</span>
          </div>
        </div>
        <button
          type="button"
          className="nq-icon-circle"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={onToggleTheme}
        >
          {darkMode ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />
            </svg>
          )}
        </button>
      </div>

      <main className="auth-stage">
        <div className="auth-card">
          {/* Log in view */}
          <section
            className={`auth-mode-panel auth-mode-panel--login ${!isLogin ? 'is-inactive' : ''}`}
            aria-hidden={!isLogin}
            aria-labelledby="login-heading"
          >
              <BrandPanel
                heading="Welcome back"
                description="Sign in to open your BTC-USD forecasting workspace and saved prediction log."
              />

              <div className="auth-form-panel">
                <div className="auth-form-inner">
                  <header className="auth-form-header">
                    <h1 id="login-heading" className="auth-form-title">Log in</h1>
                    <p className="auth-form-subtitle">Enter your email and password to continue.</p>
                  </header>

                  {loginStatus && (
                    <div
                      className={`nq-alert ${loginStatus.error ? 'nq-alert-error' : 'nq-alert-success'}`}
                      role={loginStatus.error ? 'alert' : 'status'}
                    >
                      {loginStatus.message}
                    </div>
                  )}

                  <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="login-email">Email</label>
                      <input
                        ref={loginEmailRef}
                        id="login-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        aria-invalid={Boolean(loginErrors.email)}
                        aria-describedby={loginErrors.email ? 'login-email-error' : undefined}
                        tabIndex={isLogin ? undefined : -1}
                        disabled={busy}
                        required
                      />
                      {loginErrors.email && (
                        <span id="login-email-error" className="auth-field-error" role="alert">
                          {loginErrors.email}
                        </span>
                      )}
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="login-password">Password</label>
                      <div className="auth-input-wrap">
                        <input
                          id="login-password"
                          name="password"
                          type={showLoginPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          className="auth-input auth-input--with-toggle"
                          placeholder="Enter your password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          aria-invalid={Boolean(loginErrors.password)}
                          aria-describedby={loginErrors.password ? 'login-password-error' : undefined}
                          tabIndex={isLogin ? undefined : -1}
                          disabled={busy}
                          required
                        />
                        <button
                          type="button"
                          className="auth-toggle-vis"
                          aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                          aria-pressed={showLoginPass}
                          onClick={() => setShowLoginPass((v) => !v)}
                          tabIndex={isLogin ? undefined : -1}
                          disabled={busy}
                        >
                          {showLoginPass ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      {loginErrors.password && (
                        <span id="login-password-error" className="auth-field-error" role="alert">
                          {loginErrors.password}
                        </span>
                      )}
                    </div>

                    <div className="auth-remember-row">
                      <label className="auth-checkbox-label" htmlFor="login-remember">
                        <input
                          id="login-remember"
                          type="checkbox"
                          className="auth-checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          tabIndex={isLogin ? undefined : -1}
                          disabled={busy}
                        />
                        <span>Remember me for 30 days</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="nq-btn auth-submit"
                      disabled={busy}
                      tabIndex={isLogin ? undefined : -1}
                    >
                      {busy && isLogin ? 'Logging in…' : 'Log in'}
                    </button>
                  </form>

                  <div className="auth-switch-row">
                    <span>New here?</span>
                    <button
                      type="button"
                      className="auth-switch-btn"
                      onClick={() => onSwitchMode('signup')}
                      disabled={busy}
                      tabIndex={isLogin ? undefined : -1}
                    >
                      Create account
                    </button>
                  </div>
                </div>
              </div>
          </section>

          {/* Sign up view */}
          <section
            className={`auth-mode-panel auth-mode-panel--signup ${isLogin ? 'is-inactive' : ''}`}
            aria-hidden={isLogin}
            aria-labelledby="signup-heading"
          >
              <BrandPanel
                heading="Create your account"
                description="Set up local access to explore Bitcoin volatility scenarios and model metrics."
              />

              <div className="auth-form-panel">
                <div className="auth-form-inner">
                  <header className="auth-form-header">
                    <h1 id="signup-heading" className="auth-form-title">Sign up</h1>
                    <p className="auth-form-subtitle">Use your email and a strong password.</p>
                  </header>

                  {signupStatus && (
                    <div
                      className={`nq-alert ${signupStatus.error ? 'nq-alert-error' : 'nq-alert-success'}`}
                      role={signupStatus.error ? 'alert' : 'status'}
                    >
                      {signupStatus.message}
                    </div>
                  )}

                  <form className="auth-form" onSubmit={handleSignupSubmit} noValidate>
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-email">Email</label>
                      <input
                        ref={signupEmailRef}
                        id="signup-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        aria-invalid={Boolean(signupErrors.email)}
                        aria-describedby={signupErrors.email ? 'signup-email-error' : undefined}
                        tabIndex={!isLogin ? undefined : -1}
                        disabled={busy}
                        required
                      />
                      {signupErrors.email && (
                        <span id="signup-email-error" className="auth-field-error" role="alert">
                          {signupErrors.email}
                        </span>
                      )}
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-password">Password</label>
                      <div className="auth-input-wrap">
                        <input
                          id="signup-password"
                          name="password"
                          type={showSignupPass ? 'text' : 'password'}
                          autoComplete="new-password"
                          className="auth-input auth-input--with-toggle"
                          placeholder="Create a password"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          aria-invalid={Boolean(signupErrors.password)}
                          aria-describedby={
                            signupErrors.password
                              ? 'signup-password-error signup-password-hint'
                              : 'signup-password-hint'
                          }
                          tabIndex={!isLogin ? undefined : -1}
                          disabled={busy}
                          required
                        />
                        <button
                          type="button"
                          className="auth-toggle-vis"
                          aria-label={showSignupPass ? 'Hide password' : 'Show password'}
                          aria-pressed={showSignupPass}
                          onClick={() => setShowSignupPass((v) => !v)}
                          tabIndex={!isLogin ? undefined : -1}
                          disabled={busy}
                        >
                          {showSignupPass ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      <span id="signup-password-hint" className="auth-policy-hint">
                        8–128 characters, including at least one letter and one number.
                      </span>
                      {signupErrors.password && (
                        <span id="signup-password-error" className="auth-field-error" role="alert">
                          {signupErrors.password}
                        </span>
                      )}
                    </div>

                    <div className="auth-field">
                      <label className="auth-label" htmlFor="signup-confirm">Confirm password</label>
                      <div className="auth-input-wrap">
                        <input
                          id="signup-confirm"
                          name="confirm_password"
                          type={showConfirmPass ? 'text' : 'password'}
                          autoComplete="new-password"
                          className="auth-input auth-input--with-toggle"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          aria-invalid={Boolean(signupErrors.confirmPassword)}
                          aria-describedby={signupErrors.confirmPassword ? 'signup-confirm-error' : undefined}
                          tabIndex={!isLogin ? undefined : -1}
                          disabled={busy}
                          required
                        />
                        <button
                          type="button"
                          className="auth-toggle-vis"
                          aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                          aria-pressed={showConfirmPass}
                          onClick={() => setShowConfirmPass((v) => !v)}
                          tabIndex={!isLogin ? undefined : -1}
                          disabled={busy}
                        >
                          {showConfirmPass ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      {signupErrors.confirmPassword && (
                        <span id="signup-confirm-error" className="auth-field-error" role="alert">
                          {signupErrors.confirmPassword}
                        </span>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="nq-btn auth-submit"
                      disabled={busy}
                      tabIndex={!isLogin ? undefined : -1}
                    >
                      {busy && !isLogin ? 'Creating account…' : 'Create account'}
                    </button>
                  </form>

                  <div className="auth-switch-row">
                    <span>Already have an account?</span>
                    <button
                      type="button"
                      className="auth-switch-btn"
                      onClick={() => onSwitchMode('login')}
                      disabled={busy}
                      tabIndex={!isLogin ? undefined : -1}
                    >
                      Log in
                    </button>
                  </div>
                </div>
              </div>
          </section>
        </div>
      </main>
    </div>
  );
}
