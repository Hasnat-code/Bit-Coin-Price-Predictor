import React from 'react';

export default function Footer() {
  return (
    <footer className="nq-footer">
      <div className="nq-footer-l">
        © 2026 NeuralQuant &nbsp;·&nbsp; LSTM v3.0 &nbsp;·&nbsp; Data: Yahoo Finance &nbsp;·&nbsp;
        Not financial advice
      </div>
      <div className="nq-footer-r">
        <a href="#section-dashboard">Documentation</a>
        <a href="#section-lstm">API Reference</a>
        <a href="#section-analysis">Model Cards</a>
        <a href="#section-history">Privacy Policy</a>
        <a href="#section-dashboard" style={{ color: 'var(--accent)', fontWeight: 600 }}>
          ♥ Made with NeuralQuant
        </a>
      </div>
    </footer>
  );
}
