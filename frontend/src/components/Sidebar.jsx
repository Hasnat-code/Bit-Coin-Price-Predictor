import React, { useEffect } from 'react';

function RailIcon({ name }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (name) {
    case 'home':
      return (
        <svg {...props}>
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case 'predict':
      return (
        <svg {...props}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case 'analysis':
      return (
        <svg {...props}>
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case 'history':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case 'theme':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Sidebar({
  open,
  setOpen,
  activeTab,
  onSelectTab,
  onScrollTo,
  darkMode,
  onToggleTheme,
}) {
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  return (
    <>
    {open && <button type="button" className="nq-rail-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside id="sidebar-navigation" className={`nq-rail ${open ? 'is-open' : ''}`} aria-label="Sidebar navigation" inert={!open ? '' : undefined}>
      <button type="button" className="nq-rail-close" aria-label="Close navigation" onClick={() => setOpen(false)}>Close &times;</button>
      <div
        className="nq-rail-brand"
        title="NeuralQuant"
        onClick={() => onSelectTab('dashboard')}
      >
        ₿
      </div>

      <div className="nq-rail-group">
        <button
          type="button"
          className={`nq-rail-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          title="Overview / Dashboard"
          onClick={() => {
            onSelectTab('dashboard');
            onScrollTo('section-dashboard', 'dashboard'); setOpen(false);
          }}
        >
          <RailIcon name="home" /><span>Dashboard</span>
        </button>

        <button
          type="button"
          className="nq-rail-btn"
          title="Forecast Controls"
          onClick={() => { onScrollTo('section-lstm', 'dashboard'); setOpen(false); }}
        >
          <RailIcon name="predict" /><span>Forecast</span>
        </button>

        <button
          type="button"
          className={`nq-rail-btn ${activeTab === 'analysis' ? 'active' : ''}`}
          title="Deep Historical Analysis"
          onClick={() => {
            onSelectTab('analysis');
            onScrollTo('section-analysis', 'analysis'); setOpen(false);
          }}
        >
          <RailIcon name="analysis" /><span>Analysis</span>
        </button>

        <button
          type="button"
          className="nq-rail-btn"
          title="Prediction History"
          onClick={() => { onScrollTo('section-history', 'dashboard'); setOpen(false); }}
        >
          <RailIcon name="history" /><span>Prediction History</span>
        </button>
      </div>

      <div className="nq-rail-bottom">
        <button
          type="button"
          className="nq-rail-btn"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          onClick={onToggleTheme}
        >
          <RailIcon name="theme" /><span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
      </div>
    </aside>
    </>
  );
}
