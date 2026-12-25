import React from 'react';

export default function Footer({ navigate }) {
  return (
    <footer className="nq-footer">
      <div className="nq-footer-links">
        <a
          href="#section-methodology"
          aria-label="Open analysis and features"
          title="Analysis"
          onClick={(event) => {
          event.preventDefault();
          navigate('section-methodology', 'analysis');
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </svg>
        </a>
        <a
          href="#section-history"
          aria-label="Open prediction history"
          title="Prediction history"
          onClick={(event) => {
          event.preventDefault();
          navigate('section-history', 'dashboard');
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5M12 7v5l3 2" />
          </svg>
        </a>
        <a
          href="#section-lstm"
          aria-label="Open forecast controls"
          title="Forecast"
          onClick={(event) => {
            event.preventDefault();
            navigate('section-lstm', 'dashboard');
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 17l5-5 4 4 7-8" />
            <path d="M15 8h5v5" />
          </svg>
        </a>
      </div>
    </footer>
  );
}
