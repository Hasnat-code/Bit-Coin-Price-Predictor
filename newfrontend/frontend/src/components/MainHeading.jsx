import React from 'react';

export default function MainHeading() {
  return (
    <div className="nq-main-heading">
      <div className="nq-eyebrow" style={{ justifyContent: 'center' }}>
        LSTM Neural Intelligence
      </div>
      <h1 className="nq-main-h1">
        Neural<em>Quant</em>
        <br />
        <span style={{ fontSize: '0.82em' }}>
          Predict Before
          <br />
          the Market Moves
        </span>
      </h1>
      <p className="nq-main-sub">
        Advanced LSTM deep learning on live crypto data — RSI signals, price forecasts and
        backtested accuracy in real time.
      </p>
    </div>
  );
}
