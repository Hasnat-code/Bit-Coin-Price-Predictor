import React, { useEffect, useState } from 'react';

export default function ClockCtaSection({ onSeeAction, onRunLstm }) {
  const [angles, setAngles] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const s = now.getSeconds();
      const m = now.getMinutes();
      const h = now.getHours() % 12;
      setAngles({
        s: s * 6,
        m: m * 6 + s * 0.1,
        h: h * 30 + m * 0.5,
      });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="nq-clock-section">
      <div className="nq-clock-wrap">
        <div className="nq-clock-face">
          <div className="nq-arc-orange" />
          <div className="nq-arc-blue" />
          <div className="nq-clock-inner">
            <div className="nq-clock-center">
              <div
                className="nq-hand nq-hand-h"
                style={{ transform: `rotate(${angles.h}deg)` }}
              />
              <div
                className="nq-hand nq-hand-m"
                style={{ transform: `rotate(${angles.m}deg)` }}
              />
              <div
                className="nq-hand nq-hand-s"
                style={{ transform: `rotate(${angles.s}deg)` }}
              />
              <div className="nq-clock-dot" />
            </div>
          </div>
        </div>
      </div>

      <div className="nq-cta-block">
        <div className="nq-cta-eye">Start your journey</div>
        <h2 className="nq-cta-h2">
          Trade Smarter.
          <br />
          Predict <em>Earlier.</em>
        </h2>
        <p className="nq-cta-sub">
          NeuralQuant uses deep LSTM networks trained on live market data to give you an edge
          before the market moves.
        </p>
        <div className="nq-cta-btns">
          <button type="button" className="btn-outline" onClick={onSeeAction}>
            ⚡ See in Action
          </button>
          <button type="button" className="btn-solid" onClick={onRunLstm}>
            + Run LSTM Now
          </button>
        </div>
      </div>
    </section>
  );
}
