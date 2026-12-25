import React, { useMemo } from 'react';

function buildSparklineGeometry(hist) {
  if (!hist || hist.length < 5) return null;
  const slice = hist.slice(-90).map((r) => r.close);
  const n = slice.length;
  const lo = Math.min(...slice);
  const hi = Math.max(...slice);
  const rng = hi !== lo ? hi - lo : 1;

  const W = 660;
  const H = 140;
  const PAD = 10;

  const points = slice.map((v, i) => {
    const x = PAD + (i / (n - 1)) * (W - PAD * 2);
    const y = PAD + (1 - (v - lo) / rng) * (H - PAD * 2);
    return { x, y };
  });

  const ptsStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaStr =
    `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} ` +
    points
      .slice(1)
      .map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ') +
    ` L${points[points.length - 1].x.toFixed(1)},${H + PAD} L${points[0].x.toFixed(1)},${H + PAD} Z`;

  return {
    ptsStr,
    areaStr,
    last: points[points.length - 1],
    hi,
    lo,
  };
}

export default function HeroSection({ selectedCoin, histData, onActionClick }) {
  const spark = useMemo(() => buildSparklineGeometry(histData), [histData]);

  return (
    <section id="section-top" className="nq-hero">
      <div className="nq-beam" />
      <div className="nq-halo" />

      <div className="nq-hero-content">
        <div className="nq-eyebrow">LSTM Neural Intelligence</div>
        <h1 className="nq-hero-h1">
          Neural<em>Quant</em>
          <br />
          Predict Before
          <br />
          the Market Moves
        </h1>
        <p className="nq-hero-sub">
          Advanced LSTM deep learning on live crypto data — RSI signals, price forecasts and
          backtested accuracy in real time.
        </p>
        <a
          className="nq-pill-cta"
          href="#section-dashboard"
          onClick={(e) => {
            e.preventDefault();
            onActionClick();
          }}
        >
          SEE IN ACTION &nbsp;→
        </a>
      </div>

      <div className="nq-hero-frame">
        <div className="nq-frame-dots">
          <div className="nq-dot" style={{ background: '#ff5f57' }} />
          <div className="nq-dot" style={{ background: '#febc2e' }} />
          <div className="nq-dot" style={{ background: '#28c840' }} />
          <span
            style={{
              fontFamily: "'Space Mono', monospace",
              fontSize: 13,
              color: 'var(--muted)',
              marginLeft: 8,
            }}
          >
            {selectedCoin.name} · 90-Day Close
          </span>
        </div>

        <div className="nq-spark-box">
          {spark ? (
            <svg
              viewBox="0 0 680 160"
              xmlns="http://www.w3.org/2000/svg"
              style={{ width: '100%', height: '100%', display: 'block' }}
            >
              <defs>
                <linearGradient id="spkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="10" y1="50" x2="670" y2="50" stroke="var(--border)" strokeWidth="1" />
              <line x1="10" y1="90" x2="670" y2="90" stroke="var(--border)" strokeWidth="1" />
              <line x1="10" y1="130" x2="670" y2="130" stroke="var(--border)" strokeWidth="1" />
              <path d={spark.areaStr} fill="url(#spkGrad)" transform="translate(10,0)" />
              <polyline
                points={spark.ptsStr}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                transform="translate(10,0)"
              />
              <circle
                cx={spark.last.x + 10}
                cy={spark.last.y}
                r="6"
                fill="var(--accent)"
                opacity="0.25"
              />
              <circle cx={spark.last.x + 10} cy={spark.last.y} r="3.5" fill="var(--accent)" />
              <text
                x="670"
                y="16"
                textAnchor="end"
                fontFamily="Space Mono, monospace"
                fontSize="11"
                fill="var(--muted)"
              >
                HIGH ${spark.hi.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </text>
              <text
                x="670"
                y="155"
                textAnchor="end"
                fontFamily="Space Mono, monospace"
                fontSize="11"
                fill="var(--muted)"
              >
                LOW ${spark.lo.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </text>
            </svg>
          ) : (
            <div
              style={{
                height: 160,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                color: 'var(--muted)',
                fontFamily: "'Space Mono', monospace",
                fontSize: 12,
              }}
            >
              <span style={{ fontSize: 22 }}>📡</span>
              <span>No data — check symbol</span>
            </div>
          )}
        </div>

        <div className="nq-spark-foot">
          <span>90 days ago</span>
          <span style={{ color: 'var(--accent)' }}>▲ Live · {selectedCoin.symbol}-USD</span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}
