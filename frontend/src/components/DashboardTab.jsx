import React, { useState } from 'react';
import { calculateRSI, formatUSD, getAthAtl, getPriceChanges, getSignal, getTrendAnalysis } from '../utils/marketMath';
import { SvgLineChart } from './SvgCharts';
import DetailsPanel from './DetailsPanel';
import DashboardIcon from './DashboardIcon';

const TIMEFRAMES = { '1M': 30, '3M': 90, '6M': 180, '1Y': 365, '2Y': 730, ALL: 1800 };

export default function DashboardTab({ selectedCoin, histData, forecast, onPredict, onMetrics, children }) {
  const [timeframe, setTimeframe] = useState('6M');
  const prices = getPriceChanges(histData);
  const latestRsi = calculateRSI(histData.map((row) => row.close), 14).at(-1) ?? 50;
  const signal = getSignal(latestRsi);
  const previousMonth = histData.at(-31)?.close;
  const change30d = previousMonth ? (prices.current / previousMonth - 1) * 100 : 0;
  const chartSlice = histData.slice(-TIMEFRAMES[timeframe]).map((row) => ({
    label: row.date,
    close: row.close,
    volume: row.volume,
  }));
  const is24hUp = prices.change24h >= 0;
  const is7dUp = prices.change7d >= 0;
  const forecastMarker = forecast && { label: 'Next-day forecast', value: forecast.predicted_next_close };

  return (
    <div id="section-dashboard" className="nq-dash-grid">
      <div className="nq-card nq-asset-card">
        <div className="nq-asset-left">
          <div className="nq-coin-emblem">BTC</div>
          <div>
            <h1 className="nq-asset-name">{selectedCoin.name}</h1>
            <div className="nq-asset-sub">{selectedCoin.symbol} · Rank #{selectedCoin.rank} · LSTM Neural Intelligence</div>
          </div>
        </div>
        <div className="nq-asset-subrow">
          <span className="nq-asset-price-inline">{formatUSD(prices.current)}</span>
          <span className={`nq-delta-inline ${is24hUp ? 'is-up' : ''}`}
            style={{ color: is24hUp ? 'var(--up)' : 'var(--down)' }}>
            {is24hUp ? '↑' : '↓'} {Math.abs(prices.change24h).toFixed(2)}%
          </span>
        </div>

        <div className="nq-asset-actions">
          <button type="button" className="nq-btn" onClick={onPredict}>
            <DashboardIcon name="forecast" /> Predict Tomorrow
          </button>
          <button type="button" className="nq-btn-outline" onClick={onMetrics}>
            <DashboardIcon name="metrics" /> Test Metrics
          </button>
        </div>
      </div>

      <div className="nq-kpi-grid">
        <div className="nq-kpi-card">
          <div className="nq-kpi-head">
            <div className="nq-kpi-lbl">Latest Close</div>
            <span className="nq-kpi-icon"><DashboardIcon name="price" /></span>
          </div>
          <div className="nq-kpi-val">{formatUSD(prices.current)}</div>
          <div className="nq-kpi-sub">
            <span>{histData.at(-1).date}</span>
            <span className="nq-kpi-highlight-change">
              {is24hUp ? '↑' : '↓'} {prices.change24h.toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="nq-kpi-card">
          <div className="nq-kpi-head">
            <div className="nq-kpi-lbl">24h Change</div>
            <span className="nq-kpi-icon"><DashboardIcon name="day" /></span>
          </div>
          <div className="nq-kpi-val" style={{ color: is24hUp ? 'var(--up)' : 'var(--down)' }}>
            {is24hUp ? '+' : ''}
            {prices.change24h.toFixed(2)}%
          </div>
          <div className="nq-kpi-sub">
            <span>Previous close</span>
            <span>{formatUSD(histData.at(-2)?.close)}</span>
          </div>
        </div>

        <div className="nq-kpi-card">
          <div className="nq-kpi-head">
            <div className="nq-kpi-lbl">7d Change</div>
            <span className="nq-kpi-icon"><DashboardIcon name="week" /></span>
          </div>
          <div className="nq-kpi-val" style={{ color: is7dUp ? 'var(--up)' : 'var(--down)' }}>
            {is7dUp ? '+' : ''}
            {prices.change7d.toFixed(2)}%
          </div>
          <div className="nq-kpi-sub">
            <span>30d Trend</span>
            <span
              style={{
                color: change30d >= 0 ? 'var(--up)' : 'var(--down)',
                fontWeight: 700,
              }}
            >
              {change30d >= 0 ? '↑' : '↓'} {change30d.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="nq-kpi-card">
          <div className="nq-kpi-head">
            <div className="nq-kpi-lbl">RSI (14-Period)</div>
            <span className="nq-kpi-icon"><DashboardIcon name="rsi" /></span>
          </div>
          <div className="nq-kpi-val">{latestRsi.toFixed(2)}</div>
          <div className="nq-kpi-sub">
            <span>Signal</span>
            <span
              style={{
                color:
                  signal === 'BUY'
                    ? 'var(--up)'
                    : signal === 'SELL'
                    ? 'var(--down)'
                    : 'var(--warn)',
                fontWeight: 700,
              }}
            >
              ● {signal}
            </span>
          </div>
        </div>
      </div>

      <div className="nq-chart-card">
        <div className="nq-chart-header">
          <div className="nq-chart-asset">
            <div className="nq-chart-coin-sm">BTC</div>
            <div>
              <div className="nq-chart-title">
                {selectedCoin.name}
                <span>{selectedCoin.symbol}</span>
              </div>
              <div className="nq-chart-price-row">
                <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--txtw)' }}>
                  {formatUSD(prices.current)}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: is24hUp ? 'var(--up)' : 'var(--down)',
                  }}
                >
                  {is24hUp ? '+' : ''}
                  {prices.change24h.toFixed(2)}% (24h)
                </span>
              </div>
            </div>
          </div>

          <div className="nq-tf-pills" role="group" aria-label="Chart Timeframe">
            {Object.keys(TIMEFRAMES).map((tf) => (
              <button
                key={tf}
                type="button"
                className={`nq-tf-btn ${timeframe === tf ? 'active' : ''}`}
                aria-pressed={timeframe === tf}
                onClick={() => setTimeframe(tf)}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <SvgLineChart
          data={chartSlice}
          series={[{ key: 'close', label: 'Close', color: 'var(--blue)' }]}
          height={285}
          marker={forecastMarker}
          showVolumeBars
          valueFormatter={(v) => formatUSD(v)}
        />
      </div>

      <DetailsPanel
        selectedCoin={selectedCoin}
        prices={prices}
        latestRsi={latestRsi}
        signal={signal}
        trendData={getTrendAnalysis(histData)}
        athData={getAthAtl(histData)}
      />
      <div className="nq-main-col">{children}</div>
    </div>
  );
}
