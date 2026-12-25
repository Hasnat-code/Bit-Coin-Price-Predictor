import React, { useId, useMemo, useState } from 'react';

function downsample(data, maxPoints = 220) {
  if (data.length <= maxPoints) return data;
  const step = Math.ceil(data.length / maxPoints);
  const res = [];
  for (let i = 0; i < data.length; i += step) res.push(data[i]);
  if (res[res.length - 1] !== data[data.length - 1]) res.push(data[data.length - 1]);
  return res;
}

export function SvgLineChart({
  data,
  series,
  height = 290,
  showVolumeBars = false,
  valueFormatter = (v) => v.toFixed(2),
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const gradId = useId();
  const sampled = useMemo(() => downsample(data, 200), [data]);

  const W = 900;
  const H = height;
  const PAD_L = 68;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const { minV, maxV, maxVol, yTicks, paths } = useMemo(() => {
    if (!sampled.length) {
      return { minV: 0, maxV: 1, maxVol: 1, yTicks: [0, 0.5, 1], paths: [] };
    }
    let lo = Infinity;
    let hi = -Infinity;
    let mVol = 0;

    for (const row of sampled) {
      if (showVolumeBars && Number.isFinite(row.volume) && row.volume > mVol) {
        mVol = row.volume;
      }
      for (const s of series) {
        const val = row[s.key];
        if (Number.isFinite(val)) {
          if (val < lo) lo = val;
          if (val > hi) hi = val;
        }
      }
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      lo = 0;
      hi = 1;
    }
    if (lo === hi) {
      lo *= 0.95;
      hi *= 1.05;
      if (lo === hi) hi = lo + 1;
    }

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + t * (hi - lo));

    const builtPaths = series.map((s) => {
      const pts = sampled.map((row, idx) => {
        const x = PAD_L + (sampled.length === 1 ? plotW / 2 : (idx / (sampled.length - 1)) * plotW);
        const y = PAD_T + (1 - (row[s.key] - lo) / (hi - lo)) * plotH;
        return { x, y, val: row[s.key] };
      });
      const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const area =
        series.length === 1 && pts.length > 1
          ? `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} ` +
            pts
              .slice(1)
              .map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
              .join(' ') +
            ` L${pts[pts.length - 1].x.toFixed(1)},${PAD_T + plotH} L${pts[0].x.toFixed(1)},${
              PAD_T + plotH
            } Z`
          : null;
      return { ...s, pts, line, area };
    });

    return { minV: lo, maxV: hi, maxVol: mVol || 1, yTicks: ticks, paths: builtPaths };
  }, [sampled, series, plotW, plotH, showVolumeBars]);

  if (!sampled.length) return null;

  const xLabelIndices = [0, Math.floor(sampled.length / 2), sampled.length - 1].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const ratio = Math.max(0, Math.min(1, (relX - PAD_L) / plotW));
    setHoverIdx(Math.round(ratio * (sampled.length - 1)));
  };

  const hoveredRow = hoverIdx !== null ? sampled[hoverIdx] : null;
  const hoveredX =
    hoverIdx !== null
      ? PAD_L + (sampled.length === 1 ? plotW / 2 : (hoverIdx / (sampled.length - 1)) * plotW)
      : 0;

  return (
    <div style={{ position: 'relative' }}>
      {series.length > 1 && (
        <div
          style={{
            display: 'flex',
            gap: 16,
            marginBottom: 8,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {series.map((s) => (
            <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: s.color }}>
              <span
                style={{
                  width: 10,
                  height: 3,
                  background: s.color,
                  display: 'inline-block',
                  borderRadius: 2,
                }}
              />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series[0].color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={series[0].color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tv, i) => {
          const y = PAD_T + (1 - (tv - minV) / (maxV - minV)) * plotH;
          return (
            <g key={i}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={PAD_L - 8}
                y={y + 4}
                textAnchor="end"
                fontFamily="Inter, sans-serif"
                fontSize="10"
                fill="var(--muted)"
              >
                {valueFormatter(tv)}
              </text>
            </g>
          );
        })}

        {/* Subtle volume bars along bottom edge matching the reference chart */}
        {showVolumeBars &&
          sampled.map((row, idx) => {
            if (!Number.isFinite(row.volume)) return null;
            const barH = Math.max(3, (row.volume / maxVol) * (plotH * 0.14));
            const x = PAD_L + (sampled.length === 1 ? plotW / 2 : (idx / (sampled.length - 1)) * plotW);
            return (
              <rect
                key={`v-${idx}`}
                x={x - 1.5}
                y={PAD_T + plotH - barH}
                width="3"
                height={barH}
                rx="1"
                fill="var(--border-strong)"
                opacity="0.7"
              />
            );
          })}

        {xLabelIndices.map((idx) => {
          const x = PAD_L + (sampled.length === 1 ? plotW / 2 : (idx / (sampled.length - 1)) * plotW);
          return (
            <text
              key={idx}
              x={x}
              y={H - 8}
              textAnchor={idx === 0 ? 'start' : idx === sampled.length - 1 ? 'end' : 'middle'}
              fontFamily="Inter, sans-serif"
              fontSize="10"
              fill="var(--muted)"
            >
              {sampled[idx].label}
            </text>
          );
        })}

        {paths.map((p) => (
          <g key={p.key}>
            {p.area && <path d={p.area} fill={`url(#${gradId})`} />}
            <polyline
              points={p.line}
              fill="none"
              stroke={p.color}
              strokeWidth="1.9"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        ))}

        {hoverIdx !== null && (
          <g>
            <line
              x1={hoveredX}
              y1={PAD_T}
              x2={hoveredX}
              y2={PAD_T + plotH}
              stroke="var(--accent)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {paths.map((p) => {
              const pt = p.pts[hoverIdx];
              if (!pt) return null;
              return <circle key={p.key} cx={pt.x} cy={pt.y} r="4.5" fill={p.color} />;
            })}
          </g>
        )}
      </svg>

      {hoveredRow && (
        <div
          style={{
            marginTop: 8,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--text)',
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ color: 'var(--muted)' }}>{hoveredRow.label}</span>
          {series.map((s) => (
            <span key={s.key} style={{ color: s.color }}>
              {s.label}: {valueFormatter(hoveredRow[s.key])}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function SvgBarChart({ data, valueKey = 'value', color = 'var(--accent)', height = 210 }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data || !data.length) return null;

  const W = 900;
  const H = height;
  const PAD_L = 68;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const maxVal = Math.max(...data.map((d) => d[valueKey]), 1);
  const barGap = 8;
  const barW = Math.max(12, Math.min(54, (plotW - barGap * data.length) / data.length));
  const stepX = plotW / data.length;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {[0, 0.5, 1].map((t, i) => {
          const val = t * maxVal;
          const y = PAD_T + (1 - t) * plotH;
          return (
            <g key={i}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="var(--border)" strokeWidth="1" />
              <text
                x={PAD_L - 8}
                y={y + 4}
                textAnchor="end"
                fontFamily="Inter, sans-serif"
                fontSize="10"
                fill="var(--muted)"
              >
                ${val.toFixed(2)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const val = d[valueKey];
          const bh = Math.max(2, (val / maxVal) * plotH);
          const x = PAD_L + idx * stepX + (stepX - barW) / 2;
          const y = PAD_T + plotH - bh;
          return (
            <g
              key={idx}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="4"
                fill={color}
                opacity={hoverIdx === idx ? 1 : 0.82}
              />
              <text
                x={x + barW / 2}
                y={H - 8}
                textAnchor="middle"
                fontFamily="Inter, sans-serif"
                fontSize="10"
                fill="var(--muted)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div style={{ marginTop: 6, fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
          {data[hoverIdx].label} · Error: ${data[hoverIdx][valueKey].toFixed(2)}
        </div>
      )}
    </div>
  );
}
