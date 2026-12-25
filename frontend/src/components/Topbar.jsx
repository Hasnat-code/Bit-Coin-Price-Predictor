import React from 'react';
import { formatUSD } from '../utils/marketMath';

function NavigationIcon({ name }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  if (name === 'dashboard') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <path d="M3 17l6-6 4 4 8-9" />
      <path d="M15 6h6v6" />
    </svg>
  );
}

function ThemeIcon({ darkMode }) {
  return darkMode ? (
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
  );
}

export default function Topbar({
  sidebarOpen,
  onToggleSidebar,
  coin,
  prices,
  activeTab,
  onSelectTab,
  darkMode,
  onToggleTheme,
  user,
  onOpenAuth,
  onLogout,
  loggingOut,
}) {
  return (
    <div className="nq-header-shell">
      <div className="nq-topbar">
        <button type="button" className="nq-menu-toggle" aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={sidebarOpen} aria-controls="sidebar-navigation" onClick={onToggleSidebar}>
          <span /><span /><span />
        </button>
        <div className="nq-brand" aria-label="NeuralQuant Bitcoin forecasting">
          <span className="nq-brand-mark" aria-hidden="true">₿</span>
          <span className="nq-brand-name">Neural<span>Quant</span></span>
        </div>

        <nav className="nq-primary-nav" aria-label="Primary navigation">
          <button type="button" className={`nq-nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            onClick={() => onSelectTab('dashboard')}>
            <NavigationIcon name="dashboard" />
            <span>Dashboard</span>
          </button>
          <button type="button" className={`nq-nav-link ${activeTab === 'analysis' ? 'active' : ''}`}
            aria-current={activeTab === 'analysis' ? 'page' : undefined}
            onClick={() => onSelectTab('analysis')}>
            <NavigationIcon name="analysis" />
            <span>Analysis</span>
          </button>
        </nav>

        <div className="nq-header-actions">
          <div className="nq-market-context">
            <span className="nq-live-pill">Historical data</span>
            {prices && (
              <span className="nq-header-quote">
                <span className="nq-header-symbol">{coin.symbol}</span>
                <strong>{formatUSD(prices.current)}</strong>
                <span className={`nq-header-change ${prices.change24h >= 0 ? 'is-up' : 'is-down'}`}>
                  {prices.change24h >= 0 ? '+' : ''}{prices.change24h.toFixed(1)}%
                </span>
              </span>
            )}
          </div>
          <div className="nq-auth-pill" role="group" aria-label="Account and theme controls">
            <button
              type="button"
              className="nq-auth-pill-theme"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={onToggleTheme}
            >
              <ThemeIcon darkMode={darkMode} />
            </button>

            {user ? (
              <>
                <span className="nq-auth-pill-user" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  className="nq-auth-pill-signup"
                  onClick={onLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? 'SIGNING OUT…' : 'LOG OUT'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="nq-auth-pill-login"
                  onClick={() => onOpenAuth('login')}
                >
                  LOGIN
                </button>
                <button
                  type="button"
                  className="nq-auth-pill-signup"
                  onClick={() => onOpenAuth('signup')}
                >
                  SIGN UP
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
