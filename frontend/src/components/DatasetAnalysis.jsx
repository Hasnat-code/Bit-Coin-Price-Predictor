import React, { useEffect, useRef, useState } from 'react';
import { requestJSON } from '../api';
import { SvgBarChart } from './SvgCharts';

const COUNT = new Intl.NumberFormat();
const DECIMAL = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 8 });
const STAT_KEYS = [
  ['Min', 'min'], ['Max', 'max'], ['Mean', 'mean'], ['Median', 'median'],
  ['Std. dev.', 'std'], ['25th percentile', 'q1'], ['75th percentile', 'q3'],
];

function Distribution({ column }) {
  if (column.kind === 'date') {
    return <p className="az-row"><span>Dates</span><span>{column.earliest} — {column.latest}</span></p>;
  }
  const rows = column.kind === 'numeric'
    ? column.distribution.map(({ lower, upper, count }) => ({
      label: lower === upper ? DECIMAL.format(lower) : `${DECIMAL.format(lower)} – ${DECIMAL.format(upper)}`,
      count,
    }))
    : [...column.categories, ...(column.other_count ? [{ label: 'Other categories', count: column.other_count }] : [])];
  if (!rows.length) return <p className="nq-card-sub">This column has no values available for a distribution.</p>;

  return (
    <>
      <SvgBarChart
        key={column.name}
        data={rows.map(({ count }, index) => ({ label: String(index + 1), value: count }))}
        formatValue={(value) => COUNT.format(value)}
        valueLabel="Rows"
      />
      <div className="az-table-scroll">
        <table className="az-table">
          <thead><tr><th>Bar</th><th>{column.kind === 'numeric' ? 'Value range' : 'Category'}</th><th>Rows</th></tr></thead>
          <tbody>{rows.map(({ label, count }, index) => (
            <tr key={index}><td>{index + 1}</td><td>{label}</td><td>{COUNT.format(count)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

export function DatasetResults({ result }) {
  const [columnName, setColumnName] = useState(result.columns[0].name);
  const column = result.columns.find((item) => item.name === columnName);
  const numerical = result.columns.filter((item) => item.kind === 'numeric');
  return (
    <>
      <div className="az-card">
        <div className="az-title az-gradient-title">{result.filename}</div>
        <div className="az-stats-4 az-gradient-stat-grid">
          {[
            ['Rows', result.rows], ['Columns', result.column_count],
            ['Missing cells', result.missing_cells, result.missing_pct],
            ['Duplicate rows', result.duplicate_rows, result.duplicate_pct],
          ].map(([label, value, pct]) => (
            <div className="az-stat-box" key={label}>
              <div className="az-stat-lbl">{label}</div>
              <div className="az-stat-val">{COUNT.format(value)}</div>
              {pct != null && <div className="az-stat-sub">{pct.toFixed(2)}%</div>}
            </div>
          ))}
        </div>
        <div className="az-title az-gradient-title">Dataset Quality</div>
        <ul>{result.observations.map((observation) => <li key={observation}>{observation}</li>)}</ul>
      </div>
      <div className="az-card">
        <div className="az-title az-gradient-title">Columns &amp; Missing Values</div>
        <div className="az-table-scroll">
          <table className="az-table">
            <thead><tr><th>Column</th><th>Data type</th><th>Distinct</th><th>Missing</th><th>Missing %</th><th>Infinite</th></tr></thead>
            <tbody>{result.columns.map((item) => (
              <tr key={item.name}>
                <th scope="row">{item.name}</th><td>{item.dtype}</td><td>{COUNT.format(item.distinct)}</td>
                <td>{COUNT.format(item.missing)}</td><td>{item.missing_pct.toFixed(2)}%</td>
                <td>{COUNT.format(item.non_finite)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      {numerical.length > 0 && (
        <div className="az-card">
          <div className="az-title az-gradient-title">Descriptive Statistics</div>
          <div className="az-table-scroll">
            <table className="az-table">
              <thead><tr><th>Column</th>{STAT_KEYS.map(([label]) => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>{numerical.map((item) => (
                <tr key={item.name}>
                  <th scope="row">{item.name}</th>
                  {STAT_KEYS.map(([label, key]) => <td key={label}>{item.stats[key] == null ? '—' : DECIMAL.format(item.stats[key])}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
      <div className="az-card">
        <div className="az-title az-gradient-title">Column Distribution</div>
        <label className="nq-label" htmlFor="distribution-column">Column</label>
        <select id="distribution-column" className="nq-select" value={columnName}
          onChange={(event) => setColumnName(event.target.value)}>
          {result.columns.map((item) => <option key={item.name}>{item.name}</option>)}
        </select>
        <Distribution column={column} />
      </div>
    </>
  );
}

export default function DatasetAnalysis() {
  const [source, setSource] = useState('bundled');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const activeRequest = useRef(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  async function handleAnalyze(event) {
    event.preventDefault();
    if (activeRequest.current) return;
    setError('');
    setResult(null);
    const controller = new AbortController();
    let options = { signal: controller.signal };
    if (source === 'upload') {
      if (!file || !/\.csv$/i.test(file.name)) {
        setError('Select a CSV file to analyze.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('CSV files must be 10 MB or smaller.');
        return;
      }
      const body = new FormData();
      body.append('file', file);
      options = { ...options, method: 'POST', body };
    }
    activeRequest.current = controller;
    setBusy(true);
    try {
      const data = await requestJSON('/api/dataset/analyze', options);
      if (!controller.signal.aborted) setResult(data);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <>
      <section className="az-card az-header-card az-action-card az-dataset-hero" aria-labelledby="dataset-title">
        <div id="dataset-title" className="az-title">Analyze Dataset</div>
        <form className="az-filter-grid" onSubmit={handleAnalyze}>
          <div>
            <label className="nq-label" htmlFor="dataset-source">Dataset</label>
            <select id="dataset-source" className="nq-select" value={source} disabled={busy} onChange={(event) => {
              setSource(event.target.value);
              setFile(null);
              setError('');
              setResult(null);
            }}>
              <option value="bundled">Bundled BTC-USD dataset</option>
              <option value="upload">Upload a CSV</option>
            </select>
          </div>
          {source === 'upload' && (
            <div>
              <label className="nq-label" htmlFor="dataset-file">CSV file · up to 10 MB</label>
              <input id="dataset-file" className="nq-input" type="file" accept=".csv,text/csv" required disabled={busy}
                onChange={(event) => { setFile(event.target.files[0] ?? null); setResult(null); setError(''); }} />
            </div>
          )}
          <button type="submit" className="nq-btn" disabled={busy}>Analyze Dataset</button>
        </form>
        {busy && <div className="nq-spinner-row" role="status"><span className="nq-spinner" />Analyzing dataset…</div>}
        {error && <div className="nq-alert nq-alert-warning" role="alert">{error}</div>}
        {result && <div className="nq-alert nq-alert-success" role="status">Dataset analysis complete.</div>}
      </section>
      {result && <DatasetResults result={result} />}
    </>
  );
}
