import React from 'react';
import { formatUSD } from '../utils/marketMath';
import DashboardIcon from './DashboardIcon';

export const MODELS = ['Ridge', 'Random Forest', 'XGBoost', 'SVR', 'LSTM', 'Ensemble'];
const percent = (value) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

export default function ForecastPanel({
  model, setModel, multiplier, setMultiplier, forecast, onRun, busy, error, metrics, metricsError,
}) {
  const estimates = forecast && { ...forecast.all_model_prices, Ensemble: forecast.ensemble_reference_close };
  const evidence = metrics?.evaluation;
  const band = evidence?.bands[model];
  return (
    <>
      <section id="section-lstm" className="nq-card">
        <div className="nq-gradient-header">
          <div className="nq-card-title">Forecast Engine · Next-day Price Prediction</div>
          <div className="nq-card-sub">Daily BTC-USD · 16 historical features · Recommended model: {metrics?.recommended_model ?? '—'}</div>
        </div>
        <form className="az-filter-grid" onSubmit={(event) => { event.preventDefault(); onRun(); }}>
          <label className="nq-label" htmlFor="forecast-model">Model
            <select id="forecast-model" className="nq-select" value={model} onChange={(event) => setModel(event.target.value)}>
              {MODELS.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="nq-label" htmlFor="forecast-volatility">
            Volatility multiplier · <output>{multiplier.toFixed(2)}×</output>
            <input id="forecast-volatility" className="nq-input" type="range" min="0.5" max="2.5" step="0.1"
              value={multiplier} onChange={(event) => setMultiplier(event.target.valueAsNumber)} />
          </label>
          <button type="submit" className="nq-btn" disabled={busy}><DashboardIcon name="forecast" /> Predict Next Close</button>
        </form>
        {busy && <div className="nq-spinner-row" role="status"><span className="nq-spinner" />Calculating forecast…</div>}
        {error && <div className="nq-alert nq-alert-warning" role="alert">{error}</div>}
        {forecast && (
          <>
            <div className="pred-box" aria-live="polite">
              <div className="pred-label">{forecast.selected_model} · Predicted next close · As of {forecast.as_of_date}</div>
              <div className="pred-price">{formatUSD(forecast.predicted_next_close)}</div>
              <div className="pred-delta">{percent(forecast.predicted_change_pct)} from {formatUSD(forecast.last_close)}</div>
              {forecast.price_interval && band && (
                <div className="pred-delta">
                  Estimated range {forecast.price_interval.map(formatUSD).join(' – ')} · Covered {band.coverage.toFixed(2)}% of {evidence.days} test days
                </div>
              )}
            </div>
            {multiplier !== 1 && (
              <p className="nq-card-sub">
                {model === 'LSTM' ? 'The LSTM forecast uses its original window. Only the scenario indicators and other model estimates change. ' : ''}
                Return to 1.00× to see the historical forecast range.
              </p>
            )}
            {forecast.all_model_prices.LSTM == null && (
              <p role="status">LSTM unavailable. The ensemble redistributes its weight across the four available models.</p>
            )}
            <div className="az-stats-3">
              {[
                ['Reliability heuristic', forecast.reliability],
                ['Effective 21d volatility', `${(forecast.effective_vol_21d * 100).toFixed(2)}%`],
                ['Model dispersion', forecast.model_dispersion.toFixed(6)],
              ].map(([label, value]) => (
                <div className="az-stat-box" key={label}>
                  <div className="az-stat-lbl">{label}</div>
                  <div className="az-stat-sub">{value}</div>
                </div>
              ))}
            </div>
            <div className="nq-gradient-header">
              <div className="az-title">Cross-model comparison</div>
            </div>
            <div className="az-table-scroll">
              <table className="az-table">
                <thead><tr><th>Model</th><th>Next close</th><th>Change</th></tr></thead>
                <tbody>{MODELS.map((name) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{estimates[name] == null ? 'Unavailable' : formatUSD(estimates[name])}</td>
                    <td>{estimates[name] == null ? '—' : percent((estimates[name] / forecast.last_close - 1) * 100)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
      </section>
      <section id="section-metrics" className="nq-card">
        <div className="nq-gradient-header">
          <div className="nq-card-title">Held-out Test Metrics</div>
          <div className="nq-card-sub">Chronological test results from the saved model artifacts.</div>
        </div>
        {metricsError && <div className="nq-alert nq-alert-warning" role="alert">{metricsError}</div>}
        {!metrics && !metricsError && <div role="status">Loading metrics…</div>}
        {metrics && (
          <div className="az-table-scroll">
            <table className="az-table">
              <thead>
                <tr><th>Model</th><th>MAE ($)</th><th>RMSE ($)</th><th>MAPE (%)</th><th>Direction (%)</th></tr>
              </thead>
              <tbody>{metrics.metrics.map((row) => (
                <tr key={row.Model}>
                  <th scope="row">{row.Model}</th>
                  {['MAE ($)', 'RMSE ($)', 'MAPE (%)', 'Dir Acc (%)'].map((key) => <td key={key}>{row[key].toFixed(2)}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {evidence && (
          <details>
            <summary className="az-title">How did the ensemble and reliability checks perform?</summary>
            <p className="nq-card-sub">RMSE in USD across {evidence.days} dates per period. Lower values indicate smaller errors.</p>
            <div className="az-table-scroll">
              <table className="az-table">
                <thead><tr><th>Method</th><th>Validation</th><th>Test</th></tr></thead>
                <tbody>{Object.entries(evidence.comparison.Validation).map(([name, value]) => (
                  <tr key={name}><th scope="row">{name}</th><td>{value.toFixed(2)}</td>
                    <td>{evidence.comparison.Test[name].toFixed(2)}</td></tr>
                ))}</tbody>
              </table>
            </div>
            <p className="nq-card-sub">The ensemble weights prices by inverse validation RMSE. Ridge had the lowest validation error among individual models.</p>
            <p className="nq-card-sub">Ridge errors by agreement and volatility. The labels are heuristic. High and Moderate had similar average absolute errors.</p>
            <div className="az-table-scroll">
              <table className="az-table">
                <thead><tr><th>Reliability</th><th>Days</th><th>MAE ($)</th><th>RMSE ($)</th></tr></thead>
                <tbody>{evidence.groups.map((group) => (
                  <tr key={group.label}><th scope="row">{group.label}</th><td>{group.days}</td>
                    <td>{group.mae?.toFixed(2) ?? '—'}</td><td>{group.rmse?.toFixed(2) ?? '—'}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        )}
      </section>
    </>
  );
}
