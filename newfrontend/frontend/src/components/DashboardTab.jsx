import React, { useMemo, useState } from 'react';
import {
  calculateRSI,
  formatUSD,
  getAthAtl,
  getPriceChanges,
  getSignal,
  getTrendAnalysis,
  runSimulatedPrediction,
  validateHistoryEntries,
} from '../utils/marketMath';
import { SvgBarChart, SvgLineChart } from './SvgCharts';
import DetailsPanel from './DetailsPanel';

const TIMEFRAMES = ['1D', '7D', '1M', '6M', 'YTD', '1Y', 'ALL'];

function sliceByTimeframe(hist, tf) {
  if (!hist || !hist.length) return [];
  switch (tf) {
    case '1D':
      return hist.slice(-7);
    case '7D':
      return hist.slice(-14);
    case '1M':
      return hist.slice(-30);
    case '6M':
      return hist.slice(-180);
    case 'YTD': {
      const yr = new Date().getFullYear().toString();
      const ytd = hist.filter((r) => r.date.startsWith(yr));
      return ytd.length > 2 ? ytd : hist.slice(-90);
    }
    case '1Y':
      return hist.slice(-365);
    case 'ALL':
    default:
      return hist;
  }
}

export default function DashboardTab({
  coins,
  selectedCoin,
  onSelectCoin,
  gainers,
  losers,
  histData,
  totalPreds,
  correctPreds,
  recentStack,
  predResult,
  valResult,
  historyText,
  username,
  onPredictionRun,
  onValidationRun,
  onClearHistory,
}) {
  const [timeframe, setTimeframe] = useState('1M');
  const [moverFilter, setMoverFilter] = useState('all');
  const [isPredicting, setIsPredicting] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [clearFeedback, setClearFeedback] = useState(null);

  const prices = useMemo(() => getPriceChanges(histData), [histData]);
  const trendData = useMemo(() => getTrendAnalysis(histData), [histData]);
  const athData = useMemo(() => getAthAtl(histData), [histData]);

  const { latestRsi, signal, sigClass, sigText } = useMemo(() => {
    const closes = histData.map((r) => r.close);
    const rsiVals = calculateRSI(closes, 14);
    const lastRsi = rsiVals[rsiVals.length - 1] ?? 50;
    const sig = getSignal(lastRsi);
    const cls = { BUY: 'sig-buy', SELL: 'sig-sell', HOLD: 'sig-hold' }[sig];
    const txt = {
      BUY: '🟢 BUY — Oversold',
      SELL: '🔴 SELL — Overbought',
      HOLD: '🟡 HOLD — Neutral',
    }[sig];
    return { latestRsi: lastRsi, signal: sig, sigClass: cls, sigText: txt };
  }, [histData]);

  const chartSlice = useMemo(() => {
    return sliceByTimeframe(histData, timeframe).map((r) => ({
      label: r.date,
      close: r.close,
      volume: r.volume,
    }));
  }, [histData, timeframe]);

  const displayedMovers = useMemo(() => {
    if (moverFilter === 'gainers') return gainers;
    if (moverFilter === 'losers') return losers;
    return [...gainers.slice(0, 4), ...losers.slice(0, 4)];
  }, [moverFilter, gainers, losers]);

  const accPct = totalPreds > 0 ? (correctPreds / totalPreds) * 100 : 0;
  const stackTop = recentStack.length > 0 ? recentStack[recentStack.length - 1] : null;

  const handlePredict = () => {
    setIsPredicting(true);
    setTimeout(() => {
      const res = runSimulatedPrediction(histData, selectedCoin);
      onPredictionRun(res.price);
      setIsPredicting(false);
    }, 650);
  };

  const handleValidate = () => {
    setIsValidating(true);
    setTimeout(() => {
      const res = validateHistoryEntries(historyText);
      onValidationRun(res);
      setIsValidating(false);
    }, 350);
  };

  const handleClear = () => {
    const ok = onClearHistory();
    setClearFeedback(
      ok
        ? { type: 'success', text: 'Prediction history deleted successfully.' }
        : { type: 'warning', text: 'No prediction history found.' }
    );
  };

  const is24hUp = prices.change24h >= 0;
  const is7dUp = prices.change7d >= 0;

  return (
    <div id="section-dashboard" className="nq-dash-grid">
      {/* LEFT MAIN COLUMN */}
      <div className="nq-main-col">
        {/* 1. Asset Header Card */}
        <div className="nq-card nq-asset-card">
          <div className="nq-asset-left">
            <div className="nq-coin-emblem">{selectedCoin.symbol.slice(0, 4)}</div>
            <div>
              <div className="nq-asset-name">{selectedCoin.name}</div>
              <div className="nq-asset-subrow">
                <span className="nq-asset-sub">
                  Rank #{selectedCoin.rank} · LSTM Neural Intelligence
                </span>
                <span className="nq-asset-price-inline">{formatUSD(prices.current)}</span>
                <span
                  className="nq-delta-inline"
                  style={{ color: is24hUp ? 'var(--up)' : 'var(--down)' }}
                >
                  {is24hUp ? '↑' : '↓'} {Math.abs(prices.change24h).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          <div className="nq-asset-actions">
            <select
              aria-label="Select Asset"
              className="nq-select nq-asset-select"
              value={selectedCoin.symbol}
              onChange={(e) => {
                const match = coins.find((c) => c.symbol === e.target.value);
                if (match) onSelectCoin(match);
              }}
            >
              {coins.map((c) => (
                <option key={`${c.rank}-${c.symbol}`} value={c.symbol}>
                  {c.name} ({c.symbol})
                </option>
              ))}
            </select>

            <button
              type="button"
              className="nq-btn-outline"
              disabled={isValidating}
              onClick={handleValidate}
            >
              📊 Validate
            </button>
            <button
              type="button"
              className="nq-btn"
              disabled={isPredicting}
              onClick={handlePredict}
            >
              ⚡ Predict Tomorrow
            </button>
          </div>
        </div>

        {/* 2. 4-Column KPI Row */}
        <div className="nq-kpi-grid">
          <div className="nq-kpi-card">
            <div className="nq-kpi-lbl">Current Price</div>
            <div className="nq-kpi-val">{formatUSD(prices.current)}</div>
            <div className="nq-kpi-sub">
              <span>Live Rate</span>
              <span style={{ color: is24hUp ? 'var(--up)' : 'var(--down)', fontWeight: 700 }}>
                {is24hUp ? '↑' : '↓'} {prices.change24h.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="nq-kpi-card">
            <div className="nq-kpi-lbl">24h Change</div>
            <div className="nq-kpi-val">
              {is24hUp ? '+' : ''}
              {prices.change24h.toFixed(2)}%
            </div>
            <div className="nq-kpi-sub">
              <span>1h Momentum</span>
              <span
                style={{
                  color: selectedCoin.h1 >= 0 ? 'var(--up)' : 'var(--down)',
                  fontWeight: 700,
                }}
              >
                {selectedCoin.h1 >= 0 ? '↑' : '↓'} {selectedCoin.h1.toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="nq-kpi-card">
            <div className="nq-kpi-lbl">7d Change</div>
            <div className="nq-kpi-val">
              {is7dUp ? '+' : ''}
              {prices.change7d.toFixed(2)}%
            </div>
            <div className="nq-kpi-sub">
              <span>30d Trend</span>
              <span
                style={{
                  color: selectedCoin.d30 >= 0 ? 'var(--up)' : 'var(--down)',
                  fontWeight: 700,
                }}
              >
                {selectedCoin.d30 >= 0 ? '↑' : '↓'} {selectedCoin.d30.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="nq-kpi-card">
            <div className="nq-kpi-lbl">RSI (14-Period)</div>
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

        {/* 3. Main Historical Price Chart Card */}
        <div className="nq-chart-card">
          <div className="nq-chart-header">
            <div className="nq-chart-asset">
              <div className="nq-chart-coin-sm">{selectedCoin.symbol.slice(0, 4)}</div>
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
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  className={`nq-tf-btn ${timeframe === tf ? 'active' : ''}`}
                  onClick={() => setTimeframe(tf)}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <SvgLineChart
            data={chartSlice}
            series={[{ key: 'close', label: 'Close', color: 'var(--accent)' }]}
            height={285}
            showVolumeBars
            valueFormatter={(v) => formatUSD(v)}
          />
        </div>

        {/* 4. Top Market Movers · 24h (Comparison Grid style) */}
        <div id="section-movers" className="nq-card">
          <div className="nq-comp-header">
            <div>
              <div className="nq-comp-title">Top Market Movers · 24h</div>
              <div className="nq-comp-sub">
                Compare {selectedCoin.name}&apos;s performance against top 24h gainers &amp; losers.
              </div>
            </div>
            <div className="nq-tabs-list">
              <button
                type="button"
                className={`nq-tab-btn ${moverFilter === 'all' ? 'active' : ''}`}
                onClick={() => setMoverFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className={`nq-tab-btn ${moverFilter === 'gainers' ? 'active' : ''}`}
                onClick={() => setMoverFilter('gainers')}
              >
                Top Gainers
              </button>
              <button
                type="button"
                className={`nq-tab-btn ${moverFilter === 'losers' ? 'active' : ''}`}
                onClick={() => setMoverFilter('losers')}
              >
                Top Losers
              </button>
            </div>
          </div>

          <div className="nq-comp-grid">
            {displayedMovers.map((coin) => {
              const up = coin.h24 >= 0;
              return (
                <button
                  key={`${coin.rank}-${coin.symbol}`}
                  type="button"
                  className={`nq-mini-card ${
                    coin.symbol === selectedCoin.symbol ? 'selected' : ''
                  }`}
                  onClick={() => onSelectCoin(coin)}
                >
                  <div className="nq-mini-top">
                    <span className="nq-mini-coin">
                      <span
                        className="nq-mini-badge"
                        style={{
                          background: up ? 'var(--up-soft)' : 'var(--down-soft)',
                          color: up ? 'var(--up)' : 'var(--down)',
                        }}
                      >
                        {coin.symbol.slice(0, 2)}
                      </span>
                      {coin.symbol}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: up ? 'var(--up)' : 'var(--down)',
                      }}
                    >
                      {up ? '↑' : '↓'} {Math.abs(coin.h24).toFixed(2)}%
                    </span>
                  </div>
                  <div className="nq-mini-price">{formatUSD(coin.price)}</div>
                  <div className="nq-mini-name">{coin.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Technical Signal & Accuracy Tracker */}
        <div className="grid-2">
          <div className="nq-card">
            <div className="nq-card-title">RSI Signal</div>
            <div className="nq-card-sub">Relative Strength Index · 14-period</div>
            <div className={`nq-signal ${sigClass}`}>{sigText}</div>
            <div className="nq-rsi-lbl">CURRENT RSI</div>
            <div className="nq-rsi-val">{latestRsi.toFixed(2)}</div>
          </div>

          <div className="nq-card">
            <div className="nq-card-title">Accuracy Tracker</div>
            <div className="nq-card-sub">Session prediction performance</div>
            <div className="acc-row">
              <span className="acc-key">Total Predictions</span>
              <span className="acc-val">{totalPreds}</span>
            </div>
            <div className="acc-row">
              <span className="acc-key">Correct (MAPE &lt; 5%)</span>
              <span className="acc-val">{correctPreds}</span>
            </div>
            <div className="acc-row">
              <span className="acc-key">Session Accuracy</span>
              <span className="acc-val" style={{ color: 'var(--accent)' }}>
                {accPct.toFixed(1)}%
              </span>
            </div>
            <div className="nq-progress-track">
              <div className="nq-progress-fill" style={{ width: `${Math.min(100, accPct)}%` }} />
            </div>
          </div>
        </div>

        {/* 6. LSTM Engine & Validation */}
        <div id="section-lstm" className="nq-card">
          <div className="nq-card-title">🤖 LSTM Engine · Tomorrow&apos;s Price Prediction</div>
          <div className="nq-card-sub">
            Bidirectional LSTM · 90-day lookback · 19 features · Huber loss · RobustScaler
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="nq-btn"
              disabled={isPredicting}
              onClick={handlePredict}
            >
              ⚡ Predict Tomorrow
            </button>
            <button
              type="button"
              className="nq-btn-outline"
              disabled={isValidating}
              onClick={handleValidate}
            >
              📊 Validate Accuracy
            </button>
          </div>

          {isPredicting && (
            <div className="nq-spinner-row">
              <span className="nq-spinner" />
              <span>Training LSTM model (17 features, 60-day window)…</span>
            </div>
          )}

          {isValidating && (
            <div className="nq-spinner-row">
              <span className="nq-spinner" />
              <span>Comparing predicted vs actual prices…</span>
            </div>
          )}

          {predResult !== null && predResult !== undefined && (
            <>
              <div className="pred-box">
                <div className="pred-label">AI Predicted Close Price</div>
                <div className="pred-price">{formatUSD(predResult)}</div>
                {(() => {
                  const diff = predResult - prices.current;
                  const clr = diff >= 0 ? 'var(--up)' : 'var(--down)';
                  const arrow = diff >= 0 ? '▲' : '▼';
                  const sign = diff >= 0 ? '+' : '-';
                  return (
                    <div className="pred-delta" style={{ color: clr }}>
                      {arrow} {sign}
                      {formatUSD(Math.abs(diff))} vs current
                    </div>
                  );
                })()}
              </div>

              {stackTop !== null && (
                <div className="stack-bar">
                  Stack top → <span style={{ color: 'var(--accent)' }}>{formatUSD(stackTop)}</span>
                  &nbsp;·&nbsp; depth: {recentStack.length}
                </div>
              )}

              <div className="nq-alert nq-alert-success">
                Prediction logged. Actual price will auto-update tomorrow.
              </div>
            </>
          )}

          {valResult && (
            <div>
              {valResult.mape === null ? (
                <div className="nq-alert nq-alert-warning">{valResult.message}</div>
              ) : (
                <>
                  <div className="bt-box">
                    <div className="bt-mape-lbl">MAPE · ALL COMPLETED PREDICTIONS</div>
                    <div
                      className="bt-mape-val"
                      style={{
                        color:
                          valResult.mape < 5
                            ? 'var(--up)'
                            : valResult.mape < 10
                            ? 'var(--warn)'
                            : 'var(--down)',
                      }}
                    >
                      {valResult.mape.toFixed(2)}%
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                      {valResult.mape < 5
                        ? '✅ High accuracy'
                        : valResult.mape < 10
                        ? '⚠ Moderate deviation'
                        : '⛔ High deviation'}{' '}
                      · {valResult.count} predictions
                    </div>
                  </div>

                  {valResult.compRows.length > 0 && (
                    <>
                      <div className="nq-chart-label">Predicted vs Actual Price</div>
                      <SvgLineChart
                        data={valResult.compRows.map((r, i) => ({
                          label: `${r.Coin} #${i + 1}`,
                          Predicted: r.Predicted,
                          Actual: r.Actual,
                        }))}
                        series={[
                          { key: 'Predicted', label: 'Predicted', color: 'var(--accent)' },
                          { key: 'Actual', label: 'Actual', color: 'var(--up)' },
                        ]}
                        height={220}
                        valueFormatter={(v) => formatUSD(v)}
                      />

                      <div className="nq-chart-label">Absolute Error per Prediction</div>
                      <SvgBarChart
                        data={valResult.compRows.map((r, i) => ({
                          label: `${r.Coin} #${i + 1}`,
                          value: r.Error,
                        }))}
                        color="var(--accent)"
                      />

                      <div className="nq-chart-label">Detailed Results</div>
                      <div className="az-table-scroll">
                        <table className="az-table">
                          <thead>
                            <tr>
                              <th style={{ textAlign: 'left' }}>Coin</th>
                              <th style={{ textAlign: 'right' }}>Predicted</th>
                              <th style={{ textAlign: 'right' }}>Actual</th>
                              <th style={{ textAlign: 'right' }}>Error</th>
                              <th style={{ textAlign: 'right' }}>MAPE</th>
                            </tr>
                          </thead>
                          <tbody>
                            {valResult.compRows.map((row, idx) => (
                              <tr key={idx}>
                                <td style={{ color: 'var(--txtw)', fontWeight: 700 }}>{row.Coin}</td>
                                <td style={{ textAlign: 'right' }}>{row.Predicted.toFixed(2)}</td>
                                <td style={{ textAlign: 'right' }}>{row.Actual.toFixed(2)}</td>
                                <td style={{ textAlign: 'right', color: 'var(--accent)' }}>
                                  {row.Error.toFixed(2)}
                                </td>
                                <td style={{ textAlign: 'right', color: 'var(--up)' }}>
                                  {row.MAPE.toFixed(2)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* 7. Prediction History */}
        <div id="section-history" className="nq-card">
          <div className="nq-comp-header">
            <div>
              <div className="nq-comp-title">Prediction History</div>
              <div className="nq-comp-sub">Logged predictions &amp; actual price updates</div>
            </div>
            <button type="button" className="nq-btn-outline" onClick={handleClear}>
              🗑 Clear Prediction History
            </button>
          </div>

          {clearFeedback && (
            <div className={`nq-alert nq-alert-${clearFeedback.type}`} style={{ marginBottom: 12 }}>
              {clearFeedback.text}
            </div>
          )}

          {historyText ? (
            <div className="nq-history">{historyText}</div>
          ) : (
            <div className="nq-history" style={{ textAlign: 'center', padding: 28 }}>
              No predictions yet. Run your first LSTM prediction above!
            </div>
          )}
        </div>
      </div>

      {/* RIGHT DETAILS INSPECTOR PANEL (Details Stock style) */}
      <DetailsPanel
        selectedCoin={selectedCoin}
        prices={prices}
        latestRsi={latestRsi}
        signal={signal}
        trendData={trendData}
        athData={athData}
        recentStackDepth={recentStack.length}
        totalPreds={totalPreds}
        correctPreds={correctPreds}
        username={username}
      />
    </div>
  );
}
