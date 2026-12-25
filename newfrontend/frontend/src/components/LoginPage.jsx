import React, { useState } from 'react';
import { saveUser, userExists, userTaken } from '../utils/storage';

export default function LoginPage({ onLoginSuccess }) {
  const [activeTab, setActiveTab] = useState('login');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regPass, setRegPass] = useState('');
  const [feedback, setFeedback] = useState(null);

  const handleSignIn = (e) => {
    e.preventDefault();
    if (userExists(loginUser, loginPass)) {
      setFeedback({ type: 'success', text: `Welcome back, ${loginUser}!` });
      onLoginSuccess(loginUser);
    } else {
      setFeedback({ type: 'error', text: 'Invalid username or password.' });
    }
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (!regUser.trim() || !regPass.trim()) {
      setFeedback({ type: 'warning', text: 'Please fill all fields.' });
      return;
    }
    if (userTaken(regUser.trim())) {
      setFeedback({ type: 'error', text: 'Username already taken.' });
      return;
    }
    saveUser(regUser.trim(), regPass);
    setFeedback({ type: 'success', text: 'Account created! Sign in above.' });
    setRegUser('');
    setRegPass('');
  };

  return (
    <div className="nq-login-page">
      <div className="nq-login-header">
        <div className="nq-login-brand">
          <div className="nq-login-icon">⚡</div>
          <div className="nq-login-title">
            Neural<em>Quant</em>
          </div>
        </div>
        <div className="nq-login-sub">LSTM-powered crypto intelligence</div>
      </div>

      <div className="nq-login-card-wrap">
        <div className="nq-login-card">
          <div className="nq-tabs-list nq-login-tabs">
            <button
              type="button"
              className={`nq-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('login');
                setFeedback(null);
              }}
            >
              🔑 &nbsp;Sign In
            </button>
            <button
              type="button"
              className={`nq-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('register');
                setFeedback(null);
              }}
            >
              ✨ &nbsp;Register
            </button>
          </div>

          {activeTab === 'login' ? (
            <form onSubmit={handleSignIn}>
              <div className="nq-field">
                <label className="nq-label" htmlFor="login-username">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  className="nq-input"
                  placeholder="your username"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                />
              </div>
              <div className="nq-field">
                <label className="nq-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="nq-input"
                  placeholder="••••••••"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                />
              </div>
              <button type="submit" className="nq-btn">
                Sign In →
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="nq-field">
                <label className="nq-label" htmlFor="reg-username">
                  Choose Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  className="nq-input"
                  placeholder="pick a username"
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                />
              </div>
              <div className="nq-field">
                <label className="nq-label" htmlFor="reg-password">
                  Choose Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="nq-input"
                  placeholder="••••••••"
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                />
              </div>
              <button type="submit" className="nq-btn">
                Create Account →
              </button>
            </form>
          )}

          {feedback && (
            <div className={`nq-alert nq-alert-${feedback.type}`}>{feedback.text}</div>
          )}
        </div>
      </div>
    </div>
  );
}
