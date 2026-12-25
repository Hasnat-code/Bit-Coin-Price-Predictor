import React, { useState } from 'react';
import { formatUSD } from '../utils/marketMath';

export default function Topbar({
  coins,
  selectedCoin,
  onSelectCoin,
  searchQuery,
  onSearchChange,
  activeTab,
  username,
  darkMode,
  onToggleTheme,
  onLogout,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const filteredCoins = coins
    .filter(
      (c) =>
        c.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        c.symbol.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
    .slice(0, 8);

  const tickerCoins = coins.slice(0, 12);

  return (
    <div className="nq-header-shell">
      <div className="nq-topbar">
        <div className="nq-breadcrumb">
          <span>🏠 Overview</span>
          <span>/</span>
          <strong>{activeTab === 'analysis' ? 'Analysis' : selectedCoin.name}</strong>
        </div>

        <div className="nq-header-actions">
          <div className="nq-search-wrap">
            <span className="nq-search-icon">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="nq-search-input"
              placeholder="Search coin..."
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 160)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setDropdownOpen(true);
              }}
            />
            {dropdownOpen && filteredCoins.length > 0 && (
              <div className="nq-search-dropdown">
                {filteredCoins.map((c) => (
                  <button
                    key={`${c.rank}-${c.symbol}`}
                    type="button"
                    className="nq-search-item"
                    onMouseDown={() => {
                      onSelectCoin(c);
                      onSearchChange('');
                      setDropdownOpen(false);
                    }}
                  >
                    <span>
                      <strong>{c.name}</strong>{' '}
                      <span style={{ color: 'var(--muted)' }}>({c.symbol})</span>
                    </span>
                    <span
                      style={{
                        color: c.h24 >= 0 ? 'var(--up)' : 'var(--down)',
                        fontWeight: 600,
                      }}
                    >
                      {c.h24 >= 0 ? '+' : ''}
                      {c.h24.toFixed(2)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <span className="nq-live-pill">
            <span className="live-dot" />
            LIVE
          </span>

          <button
            type="button"
            className="nq-icon-circle"
            title={darkMode ? 'Light Mode' : 'Dark Mode'}
            onClick={onToggleTheme}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          <div className="nq-user-pill" title={`Logged in as ${username}`}>
            <span className="nq-avatar">{username.slice(0, 1) || 'U'}</span>
            <span>{username}</span>
          </div>

          <button
            type="button"
            className="nq-icon-circle"
            title="Logout"
            onClick={onLogout}
          >
            ⇠
          </button>
        </div>
      </div>

      {/* Horizontal Crypto Ticker Strip matching the reference screenshot */}
      <div className="nq-ticker-strip">
        {tickerCoins.map((c) => {
          const isUp = c.h24 >= 0;
          return (
            <button
              key={c.symbol}
              type="button"
              className={`nq-ticker-item ${c.symbol === selectedCoin.symbol ? 'active' : ''}`}
              onClick={() => onSelectCoin(c)}
            >
              <span className="nq-ticker-dot">{c.symbol.slice(0, 2)}</span>
              <span className="nq-ticker-sym">{c.symbol}</span>
              <span className="nq-ticker-price">{formatUSD(c.price)}</span>
              <span style={{ color: isUp ? 'var(--up)' : 'var(--down)', fontWeight: 600 }}>
                {isUp ? '+' : ''}
                {c.h24.toFixed(1)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
