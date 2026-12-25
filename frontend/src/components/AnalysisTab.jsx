import React, { useMemo, useState } from 'react';
import {
  buildEnrichedRecords,
  formatUSD,
  getAthAtl,
  getMonthlyPerformance,
  getPriceZones,
  getSupportResistance,
  getTrendAnalysis,
  getVolatilityAnalysis,
  getVolumeAnomalies,
} from '../utils/marketMath';
import { SvgLineChart } from './SvgCharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ZONE_META = [
  { name: 'ATH Zone', color: 'var(--up)', dot: 'var(--positive)' },
  { name: 'High', color: 'var(--blue-text)', dot: 'var(--blue)' },
  { name: 'Normal', color: 'var(--forecast-line)', dot: 'var(--forecast-line)' },
  { name: 'Low', color: 'var(--accent-text)', dot: 'var(--primary)' },
  { name: 'ATL Zone', color: 'var(--down)', dot: 'var(--negative)' },
];

function getHeatStyle(r) {
  if (r >= 20) return { background: 'var(--up-soft)', color: 'var(--up)' };
  if (r >= 5) return { background: 'var(--blue-soft)', color: 'var(--blue-text)' };
  if (r >= 0) return { background: 'var(--accent-soft)', color: 'var(--accent-text)' };
  if (r >= -5) return { background: 'var(--warn-soft)', color: 'var(--warn)' };
  if (r >= -20) return { background: 'var(--down-soft)', color: 'var(--down)' };
  return { background: 'rgb(239 68 68 / 0.20)', color: 'var(--down)' };
}

export default function AnalysisTab({ selectedCoin, histData }) {
  const [yearFilter, setYearFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [rsiFilter, setRsiFilter] = useState('All');
  const [pageNum, setPageNum] = useState(1);

  const trendData = useMemo(() => getTrendAnalysis(histData), [histData]);
  const athData = useMemo(() => getAthAtl(histData), [histData]);
  const srData = useMemo(() => getSupportResistance(histData), [histData]);
  const zonesInfo = useMemo(() => getPriceZones(histData), [histData]);
  const monthlyEntries = useMemo(() => getMonthlyPerformance(histData), [histData]);
  const volSeries = useMemo(() => getVolatilityAnalysis(histData), [histData]);
  const anomalies = useMemo(() => getVolumeAnomalies(histData), [histData]);
  const allRecords = useMemo(() => buildEnrichedRecords(histData), [histData]);

  const trendColor = trendData.trend.includes('Bull')
    ? 'var(--up)'
    : trendData.trend.includes('Bear')
    ? 'var(--down)'
    : 'var(--warn)';

  const athColor =
    athData.pctFromAth < -30 ? 'var(--down)' : athData.pctFromAth < -10 ? 'var(--warn)' : 'var(--up)';

  const years = useMemo(() => {
    const s = new Set(monthlyEntries.map((m) => m.year));
    return Array.from(s).sort((a, b) => a - b);
  }, [monthlyEntries]);

  const monthlyStats = useMemo(() => {
    if (!monthlyEntries.length) return null;
    let best = monthlyEntries[0];
    let worst = monthlyEntries[0];
    let sum = 0;
    let pos = 0;
    let neg = 0;
    for (const item of monthlyEntries) {
      if (item.returnPct > best.returnPct) best = item;
      if (item.returnPct < worst.returnPct) worst = item;
      sum += item.returnPct;
      if (item.returnPct >= 0) pos += 1;
      else neg += 1;
    }
    return {
      best,
      worst,
      avg: sum / monthlyEntries.length,
      pos,
      neg,
      winRate: (pos / (pos + neg)) * 100,
    };
  }, [monthlyEntries]);

  const volStats = useMemo(() => {
    if (!volSeries.length) return null;
    const cur = volSeries[volSeries.length - 1].volatility;
    const avg = volSeries.reduce((a, b) => a + b.volatility, 0) / volSeries.length;
    const max = Math.max(...volSeries.map((v) => v.volatility));
    const clr = cur < avg ? 'var(--up)' : cur < avg * 1.5 ? 'var(--warn)' : 'var(--down)';
    const lbl = cur < avg ? 'Low Volatility' : cur < avg * 1.5 ? 'Moderate Volatility' : 'High Volatility';
    return { cur, avg, max, clr, lbl };
  }, [volSeries]);

  const availableYears = useMemo(() => {
    const yrs = Array.from(new Set(allRecords.map((r) => r.year))).sort((a, b) => b - a);
    return ['All', ...yrs];
  }, [allRecords]);

  const filteredRecords = useMemo(() => {
    return allRecords.filter((rec) => {
      if (yearFilter !== 'All' && rec.year !== Number(yearFilter)) return false;
      if (zoneFilter !== 'All' && rec.zoneLabel !== zoneFilter) return false;
      if (rsiFilter !== 'All' && rec.rsiLabel !== rsiFilter) return false;
      return true;
    });
  }, [allRecords, yearFilter, zoneFilter, rsiFilter]);

  const PAGE_SIZE = 50;
  const maxPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, maxPages);
  const pageRows = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div id="section-historical-analysis" className="az-view">
      <div className="az-card az-header-card az-analysis-hero">
        <div>
          <div className="az-header-title">
            {selectedCoin.name}{' '}
            <span className="az-header-sym">({selectedCoin.symbol})</span> — Deep Historical Analysis
          </div>
          <div className="az-header-sub">
            {histData[0].date} to {histData.at(-1).date} · all zones, trends, and anomalies
          </div>
        </div>
      </div>

      {/* ROW 1 */}
      <div className="az-section-head az-gradient-title">Market Regime · All-Time Levels</div>
      <div className="grid-3">
        <div className="az-card">
          <div className="az-title az-gradient-title">Trend Analysis</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: trendColor, marginBottom: 12 }}>
            {trendData.trend}
          </div>
          <div className="az-row">
            <span className="az-key">EMA-20</span>
            <span className="az-val">{formatUSD(trendData.ema20)}</span>
          </div>
          <div className="az-row">
            <span className="az-key">EMA-50</span>
            <span className="az-val">{formatUSD(trendData.ema50)}</span>
          </div>
          <div className="az-row">
            <span className="az-key">EMA-200</span>
            <span className="az-val">{formatUSD(trendData.ema200)}</span>
          </div>
          <div className="az-row">
            <span className="az-key">Trend Strength</span>
            <span className="az-val" style={{ color: 'var(--accent)' }}>
              {trendData.trendStrength.toFixed(2)}%
            </span>
          </div>
          <div className="az-row">
            <span className="az-key">Days in Regime</span>
            <span className="az-val">{trendData.emaStreakDays}</span>
          </div>
        </div>

        <div className="az-card">
          <div className="az-title az-gradient-title">All-Time High / Low</div>
          <div className="az-row">
            <span className="az-key">Current Price</span>
            <span className="az-val">{formatUSD(athData.current)}</span>
          </div>
          <div className="az-row">
            <span className="az-key">All-Time High</span>
            <span className="az-val" style={{ color: 'var(--up)' }}>
              {formatUSD(athData.ath)}
            </span>
          </div>
          <div className="az-row">
            <span className="az-key">ATH Date</span>
            <span className="az-val">{athData.athDate}</span>
          </div>
          <div className="az-row">
            <span className="az-key">% from ATH</span>
            <span className="az-val" style={{ color: athColor }}>
              {athData.pctFromAth.toFixed(1)}%
            </span>
          </div>
          <div className="az-row">
            <span className="az-key">All-Time Low</span>
            <span className="az-val" style={{ color: 'var(--down)' }}>
              {formatUSD(athData.atl)}
            </span>
          </div>
          <div className="az-row">
            <span className="az-key">ATL Date</span>
            <span className="az-val">{athData.atlDate}</span>
          </div>
          <div className="az-row">
            <span className="az-key">% from ATL</span>
            <span className="az-val" style={{ color: 'var(--up)' }}>
              +{athData.pctFromAtl.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="az-card">
          <div className="az-title az-gradient-title">Support &amp; Resistance</div>
          <div className="sr-sublabel">Resistance Levels</div>
          <div style={{ marginBottom: 14 }}>
            {srData.resistance.length > 0 ? (
              srData.resistance.map((v, idx) => (
                <span className="sr-level sr-res" key={idx}>
                  {formatUSD(v)}
                </span>
              ))
            ) : (
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>None found</span>
            )}
          </div>
          <div className="sr-sublabel">Support Levels</div>
          <div>
            {srData.support.length > 0 ? (
              srData.support.map((v, idx) => (
                <span className="sr-level sr-sup" key={idx}>
                  {formatUSD(v)}
                </span>
              ))
            ) : (
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>None found</span>
            )}
          </div>
          <div className="az-row" style={{ marginTop: 14 }}>
            <span className="az-key">Current Price</span>
            <span className="az-val" style={{ color: 'var(--accent)' }}>
              {formatUSD(srData.current)}
            </span>
          </div>
        </div>
      </div>

      {/* ROW 2: Price Zones */}
      <div className="az-section-head az-gradient-title">Price Zone History (ATH / High / Normal / Low / ATL)</div>
      <div className="az-card">
        <div className="az-title az-gradient-title">Historical Price Zones</div>
        <div className="zone-legend" style={{ marginBottom: 12 }}>
          {ZONE_META.map((z) => (
            <span className="zone-legend-item" style={{ color: z.color }} key={z.name}>
              <span className="zone-dot" style={{ background: z.dot }} />
              {z.name}
            </span>
          ))}
        </div>

        <SvgLineChart
          data={zonesInfo.series.map((s) => ({ label: s.date, close: s.close, zone: s.zone }))}
          series={[{ key: 'close', label: 'Close', color: 'var(--blue)' }]}
          height={260}
          valueFormatter={(v) => formatUSD(v)}
          renderAnnotation={(row) => ZONE_META.filter((zone) => zone.name === row.zone).map((zone) => (
            <span className="zone-legend-item" key={zone.name} style={{ color: zone.color }}>
              <span className="zone-dot" style={{ background: zone.dot }} />{zone.name}
            </span>
          ))}
        />
      </div>

      <div className="az-card">
        <div className="az-title az-gradient-title">Zone Distribution Summary</div>
        {ZONE_META.map((z) => {
          const cnt = zonesInfo.counts[z.name] || 0;
          const pct = (cnt / zonesInfo.totalDays) * 100;
          return (
            <div className="zone-row" key={z.name}>
              <span className="zone-dot" style={{ background: z.dot }} />
              <span style={{ color: 'var(--txtw)', fontWeight: 700, minWidth: 100 }}>{z.name}</span>
              <span style={{ color: 'var(--muted)', flex: 1 }}>{cnt} days</span>
              <span style={{ color: z.color, fontWeight: 700 }}>{pct.toFixed(1)}%</span>
            </div>
          );
        })}
      </div>

      {/* ROW 3: Monthly Performance Heatmap */}
      <div className="az-section-head az-gradient-title">Monthly Performance Heatmap</div>
      <div className="az-card">
        <div className="az-title az-gradient-title">Monthly Returns — Each cell = month return %</div>
        <div className="az-table-scroll">
          <table className="az-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Year</th>
                {MONTHS.map((m) => (
                  <th key={m} style={{ textAlign: 'center', padding: '8px 6px' }}>
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((yr) => {
                const map = new Map(
                  monthlyEntries.filter((e) => e.year === yr).map((e) => [e.month, e.returnPct])
                );
                return (
                  <tr key={yr}>
                    <td style={{ color: 'var(--txtw)', fontWeight: 700 }}>{yr}</td>
                    {MONTHS.map((m) => {
                      if (map.has(m)) {
                        const r = map.get(m);
                        const sign = r >= 0 ? '+' : '';
                        return (
                          <td key={m} style={{ padding: 5, textAlign: 'center' }}>
                            <span className="heat-cell" style={getHeatStyle(r)}
                              title={`${m} ${yr} · ${sign}${r.toFixed(1)}%`}>
                              {sign}
                              {r.toFixed(1)}%
                            </span>
                          </td>
                        );
                      }
                      return (
                        <td key={m} style={{ padding: 5, textAlign: 'center' }}>
                          <span style={{ color: 'var(--muted)' }} title="No return available">—</span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="heat-legend" aria-label="Monthly return color ranges">
          {[
            [20, '≥ 20%'], [5, '5% to < 20%'], [0, '0% to < 5%'],
            [-5, '−5% to < 0%'], [-20, '−20% to < −5%'], [-21, '< −20%'],
          ].map(([value, label]) => <span className="heat-cell" key={label} style={getHeatStyle(value)}>{label}</span>)}
        </div>
      </div>

      {monthlyStats && (
        <div className="az-card">
          <div className="az-title az-gradient-title">Monthly Statistics Summary</div>
          <div className="az-stats-4 az-monthly-stat-grid">
            <div className="az-stat-box">
              <div className="az-stat-lbl">BEST MONTH</div>
              <div className="az-stat-val" style={{ color: 'var(--up)' }}>
                +{monthlyStats.best.returnPct.toFixed(1)}%
              </div>
              <div className="az-stat-sub">
                {monthlyStats.best.month} {monthlyStats.best.year}
              </div>
            </div>
            <div className="az-stat-box">
              <div className="az-stat-lbl">WORST MONTH</div>
              <div className="az-stat-val" style={{ color: 'var(--down)' }}>
                {monthlyStats.worst.returnPct.toFixed(1)}%
              </div>
              <div className="az-stat-sub">
                {monthlyStats.worst.month} {monthlyStats.worst.year}
              </div>
            </div>
            <div className="az-stat-box">
              <div className="az-stat-lbl">AVG MONTHLY</div>
              <div className="az-stat-val" style={{ color: 'var(--accent)' }}>
                {monthlyStats.avg >= 0 ? '+' : ''}
                {monthlyStats.avg.toFixed(1)}%
              </div>
              <div className="az-stat-sub">all-time average</div>
            </div>
            <div className="az-stat-box">
              <div className="az-stat-lbl">WIN RATE</div>
                <div className="az-stat-val" style={{ color: 'var(--blue-text)' }}>
                {monthlyStats.winRate.toFixed(0)}%
              </div>
              <div className="az-stat-sub">
                {monthlyStats.pos}↑ / {monthlyStats.neg}↓ months
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ROW 4: Volatility Analysis */}
      <div className="az-section-head az-gradient-title">Volatility Analysis · 30-Day Rolling Annualised</div>
      <div className="az-card">
        <SvgLineChart
          data={volSeries.map((v) => ({ label: v.date, vol: v.volatility }))}
          series={[{ key: 'vol', label: 'Volatility %', color: 'var(--blue)' }]}
          height={250}
          valueFormatter={(v) => `${v.toFixed(1)}%`}
        />
      </div>

      {volStats && (
        <div className="az-card">
          <div className="az-title az-gradient-title">Volatility Summary</div>
          <div className="az-stats-3">
            <div className="az-stat-box">
              <div className="az-stat-lbl">CURRENT (30d)</div>
              <div className="az-stat-val" style={{ color: volStats.clr }}>
                {volStats.cur.toFixed(1)}%
              </div>
              <div className="az-stat-sub">{volStats.lbl}</div>
            </div>
            <div className="az-stat-box">
              <div className="az-stat-lbl">HISTORICAL AVG</div>
              <div className="az-stat-val" style={{ color: 'var(--accent)' }}>
                {volStats.avg.toFixed(1)}%
              </div>
              <div className="az-stat-sub">all-time mean</div>
            </div>
            <div className="az-stat-box">
              <div className="az-stat-lbl">ALL-TIME PEAK</div>
              <div className="az-stat-val" style={{ color: 'var(--down)' }}>
                {volStats.max.toFixed(1)}%
              </div>
              <div className="az-stat-sub">highest ever</div>
            </div>
          </div>
        </div>
      )}

      {/* ROW 5: Volume Anomalies */}
      <div className="az-section-head az-gradient-title">Volume Anomalies · Unusual Activity (2× Average)</div>
      {anomalies.length === 0 ? (
        <div className="nq-alert nq-alert-info">
          No significant volume anomalies detected in the dataset.
        </div>
      ) : (
        <div className="az-card az-table-scroll">
          <div className="az-title az-gradient-title">Recent Volume Spikes (last 30 anomaly days)</div>
          <table className="az-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Date</th>
                <th style={{ textAlign: 'right' }}>Close Price</th>
                <th style={{ textAlign: 'right' }}>Volume Ratio</th>
                <th style={{ textAlign: 'center' }}>Signal</th>
              </tr>
            </thead>
            <tbody>
              {anomalies.map((row) => {
                const rowClr = row.direction.includes('Bullish') ? 'var(--up)' : 'var(--down)';
                return (
                  <tr key={row.date}>
                    <td style={{ color: 'var(--muted)' }}>{row.date}</td>
                    <td style={{ color: 'var(--txtw)', textAlign: 'right' }}>
                      {formatUSD(row.close)}
                    </td>
                    <td style={{ color: 'var(--accent)', textAlign: 'right' }}>
                      {row.volRatio.toFixed(1)}×
                    </td>
                    <td style={{ color: rowClr, textAlign: 'center' }}>{row.direction}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ROW 6: Full Historical Record */}
      <div className="az-section-head az-gradient-title">Full Historical Record · Every Date Classified</div>

      <div className="az-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="az-filter-grid">
          <div>
            <label className="nq-label" htmlFor="hist-year">
              Filter by Year
            </label>
            <select
              id="hist-year"
              className="nq-select"
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setPageNum(1);
              }}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="nq-label" htmlFor="hist-zone">
              Filter by Zone
            </label>
            <select
              id="hist-zone"
              className="nq-select"
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setPageNum(1);
              }}
            >
              {['All', 'ATH Zone', 'High', 'Normal', 'Low', 'ATL Zone'].map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="nq-label" htmlFor="hist-rsi">
              Filter by RSI
            </label>
            <select
              id="hist-rsi"
              className="nq-select"
              value={rsiFilter}
              onChange={(e) => {
                setRsiFilter(e.target.value);
                setPageNum(1);
              }}
            >
              {['All', 'Oversold', 'Neutral', 'Overbought'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="az-page-bar">
          <div className="az-page-input-wrap">
            <label className="nq-label" htmlFor="hist-page">
              Page (1–{maxPages}, showing {Math.min(PAGE_SIZE, filteredRecords.length)} of{' '}
              {filteredRecords.length} rows)
            </label>
            <input
              id="hist-page"
              type="number"
              min={1}
              max={maxPages}
              className="nq-input"
              value={safePage}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (Number.isFinite(v)) setPageNum(Math.max(1, Math.min(maxPages, v)));
              }}
            />
          </div>
          <button
            type="button"
            className="nq-btn-outline"
            disabled={safePage <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
          >
            ← Prev
          </button>
          <button
            type="button"
            className="nq-btn-outline"
            disabled={safePage >= maxPages}
            onClick={() => setPageNum((p) => Math.min(maxPages, p + 1))}
          >
            Next →
          </button>
        </div>

        <div className="az-table-scroll">
          <div className="az-title az-gradient-title">
            {filteredRecords.length} Records · {selectedCoin.name} · Newest First
          </div>
          <table className="az-hist-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Date</th>
                <th style={{ textAlign: 'right' }}>Open</th>
                <th style={{ textAlign: 'right' }}>High</th>
                <th style={{ textAlign: 'right' }}>Low</th>
                <th style={{ textAlign: 'right' }}>Close</th>
                <th style={{ textAlign: 'center' }}>Zone</th>
                <th style={{ textAlign: 'right' }}>RSI</th>
                <th style={{ textAlign: 'center' }}>RSI Signal</th>
                <th style={{ textAlign: 'center' }}>Trend</th>
                <th style={{ textAlign: 'right' }}>1d %</th>
                <th style={{ textAlign: 'right' }}>7d %</th>
                <th style={{ textAlign: 'center' }}>Volume</th>
                <th style={{ textAlign: 'right' }}>BB Upper</th>
                <th style={{ textAlign: 'right' }}>BB Lower</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => {
                const zColor =
                  row.zoneKey === 'ath'
                    ? 'var(--up)'
                    : row.zoneKey === 'high'
                    ? 'var(--blue-text)'
                    : row.zoneKey === 'normal'
                    ? 'var(--forecast-line)'
                    : row.zoneKey === 'low'
                    ? 'var(--accent-text)'
                    : 'var(--down)';

                const rsiColor =
                  row.rsiLabel === 'Oversold'
                    ? 'var(--up)'
                    : row.rsiLabel === 'Overbought'
                    ? 'var(--down)'
                    : row.rsiLabel === 'Neutral'
                    ? 'var(--accent)'
                    : 'var(--muted)';

                const trColor =
                  row.trendLabel === 'Strong Bull'
                    ? 'var(--up)'
                    : row.trendLabel === 'Bull'
                    ? 'var(--blue-text)'
                    : row.trendLabel === 'Strong Bear'
                    ? 'var(--down)'
                    : row.trendLabel === 'Bear'
                    ? 'var(--warn)'
                    : 'var(--muted)';

                const volColor =
                  row.volLabel === 'Very High'
                    ? 'var(--down)'
                    : row.volLabel === 'High'
                    ? 'var(--warn)'
                    : row.volLabel === 'Very Low'
                    ? 'var(--accent)'
                    : 'var(--muted)';

                return (
                  <tr key={row.date}>
                    <td style={{ color: 'var(--muted)' }}>{row.date}</td>
                    <td style={{ color: 'var(--txtw)', textAlign: 'right' }}>{formatUSD(row.open)}</td>
                    <td style={{ color: 'var(--up)', textAlign: 'right' }}>{formatUSD(row.high)}</td>
                    <td style={{ color: 'var(--down)', textAlign: 'right' }}>{formatUSD(row.low)}</td>
                    <td style={{ color: 'var(--txtw)', fontWeight: 700, textAlign: 'right' }}>
                      {formatUSD(row.close)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className="zone-pill"
                        style={{ color: zColor }}
                      >
                        {row.zoneLabel}
                      </span>
                    </td>
                    <td style={{ color: rsiColor, textAlign: 'right' }}>
                      {row.rsi !== null ? row.rsi.toFixed(1) : '—'}
                    </td>
                    <td style={{ textAlign: 'center', color: rsiColor }}>{row.rsiLabel}</td>
                    <td style={{ textAlign: 'center', color: trColor }}>{row.trendLabel}</td>
                    <td
                      style={{
                        textAlign: 'right',
                        color:
                          row.r1d === null ? 'var(--muted)' : row.r1d >= 0 ? 'var(--up)' : 'var(--down)',
                      }}
                    >
                      {row.r1d !== null ? `${row.r1d >= 0 ? '+' : ''}${row.r1d.toFixed(2)}%` : '—'}
                    </td>
                    <td
                      style={{
                        textAlign: 'right',
                        color:
                          row.r7d === null ? 'var(--muted)' : row.r7d >= 0 ? 'var(--up)' : 'var(--down)',
                      }}
                    >
                      {row.r7d !== null ? `${row.r7d >= 0 ? '+' : ''}${row.r7d.toFixed(2)}%` : '—'}
                    </td>
                    <td style={{ textAlign: 'center', color: volColor, fontSize: 10 }}>{row.volLabel}</td>
                    <td style={{ color: 'var(--muted)', textAlign: 'right', fontSize: 10 }}>
                      {row.bbUpper !== null ? formatUSD(row.bbUpper) : '—'}
                    </td>
                    <td style={{ color: 'var(--muted)', textAlign: 'right', fontSize: 10 }}>
                      {row.bbLower !== null ? formatUSD(row.bbLower) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
