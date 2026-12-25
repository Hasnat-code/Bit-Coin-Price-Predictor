import React from 'react';
import { formatUSD } from '../utils/marketMath';

export default function DetailsPanel({
  selectedCoin,
  prices,
  latestRsi,
  signal,
  trendData,
  athData,
}) {
  const rows = [
    { label: 'Coin Name', value: `${selectedCoin.name} (${selectedCoin.symbol})` },
    { label: 'Latest Close', value: formatUSD(prices.current) },
    { label: 'Symbol', value: selectedCoin.symbol },
    {
      label: '24h Change',
      value: `${prices.change24h >= 0 ? '+' : ''}${prices.change24h.toFixed(2)}%`,
      color: prices.change24h >= 0 ? 'var(--up)' : 'var(--down)',
    },
    {
      label: '7d Change',
      value: `${prices.change7d >= 0 ? '+' : ''}${prices.change7d.toFixed(2)}%`,
      color: prices.change7d >= 0 ? 'var(--up)' : 'var(--down)',
    },
    { label: 'RSI (14) Signal', value: `${signal} · ${latestRsi.toFixed(2)}` },
    { label: 'Market Trend', value: trendData.trend },
    { label: 'Dataset High', value: formatUSD(athData.ath), color: 'var(--up)' },
    { label: 'Dataset Low', value: formatUSD(athData.atl), color: 'var(--down)' },
  ];

  return (
    <aside className="nq-details-card">
      <div className="nq-details-header">
        <div className="nq-details-title">Details {selectedCoin.symbol}</div>
        <div className="nq-details-sub">
          {selectedCoin.name} ({selectedCoin.symbol}) historical market metrics.
        </div>
      </div>

      <div className="nq-detail-list">
        {rows.map((r) => (
          <div className="nq-detail-row" key={r.label}>
            <span className="nq-detail-k">{r.label}</span>
            <span className="nq-detail-v" style={r.color ? { color: r.color } : undefined}>
              {r.value}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
