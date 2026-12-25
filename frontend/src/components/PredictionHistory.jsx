import React, { useEffect, useState } from 'react';
import { postJSON, requestJSON } from '../api';
import { formatUSD } from '../utils/marketMath';

export default function PredictionHistory({ forecast, onSessionExpired }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    requestJSON('/api/user-history', { signal: controller.signal })
      .then((data) => setEntries(data.entries))
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.status === 401) onSessionExpired();
        else setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, onSessionExpired]);

  async function handleSave(event) {
    event.preventDefault();
    if (!forecast || saving) return;
    const form = event.currentTarget;
    const note = form.elements.note.value.trim();
    setSaving(true);
    setStatus(null);
    try {
      const { record } = await postJSON('/api/user-history', { note, prediction: forecast });
      setEntries((previous) => [record, ...previous]);
      form.elements.note.value = '';
      setStatus({ message: 'Prediction saved.' });
    } catch (error) {
      if (error.status === 401) onSessionExpired();
      else setStatus({ error: true, message: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="section-history" className="nq-card">
      <div className="nq-gradient-header">
        <div className="nq-card-title">Prediction History</div>
        <div className="nq-card-sub">Save the current forecast to your account.</div>
      </div>
      <form onSubmit={handleSave}>
        <div className="az-filter-grid">
          <div>
            <label className="nq-label" htmlFor="history-note">Note (optional)</label>
            <input className="nq-input" id="history-note" name="note" maxLength={500} />
          </div>
        </div>
        <div className="az-page-bar">
          <button type="submit" className="nq-btn" disabled={!forecast || saving || loading}>
            {saving ? 'Saving…' : 'Save Current Prediction'}
          </button>
          <a className="nq-btn-outline" href="/api/user-history/download" download>Download .txt Log</a>
        </div>
      </form>
      {status && (
        <div className={`nq-alert ${status.error ? 'nq-alert-warning' : 'nq-alert-success'}`}
          role={status.error ? 'alert' : 'status'}>{status.message}</div>
      )}
      {loading && <p role="status">Loading saved entries…</p>}
      {loadError && (
        <div className="nq-alert nq-alert-warning" role="alert">
          {loadError}{' '}
          <button className="nq-btn-outline" type="button" disabled={saving} onClick={() => {
            setLoadError('');
            setLoading(true);
            setAttempt((value) => value + 1);
          }}>Retry</button>
        </div>
      )}
      {!loading && !loadError && !entries.length && <p className="nq-card-sub">No predictions saved yet.</p>}
      {entries.length > 0 && (
        <div className="az-table-scroll">
          <table className="az-table">
            <thead>
              <tr><th>Saved (UTC)</th><th>Forecast date</th><th>Model</th><th>Next close</th><th>Change</th><th>Multiplier</th><th>Reliability</th><th>Note</th></tr>
            </thead>
            <tbody>{entries.map(({ saved_at, user, prediction }, index) => (
              <tr key={`${saved_at}-${index}`}>
                <td>{saved_at}</td>
                <td>{prediction.as_of_date}</td><td>{prediction.selected_model}</td>
                <td>{formatUSD(prediction.predicted_next_close)}</td>
                <td>{prediction.predicted_change_pct.toFixed(3)}%</td>
                <td>{prediction.volatility_multiplier.toFixed(2)}×</td><td>{prediction.reliability}</td><td>{user.note}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
