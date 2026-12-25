import React from 'react';

function MoverRows({ items, color }) {
  return items.map((coin) => {
    const chg = Number(coin.h24);
    const sign = chg > 0 ? '+' : '';
    return (
      <div className="lcard-row" key={`${coin.rank}-${coin.symbol}`}>
        <span className="lcard-sym">{coin.symbol.slice(0, 10)}</span>
        <span className="lcard-name">{coin.name.slice(0, 22)}</span>
        <span className="lcard-chg" style={{ color }}>
          {sign}
          {chg.toFixed(2)}%
        </span>
      </div>
    );
  });
}

export default function MarketMovers({ gainers, losers }) {
  return (
    <>
      <div id="section-movers" className="nq-sec">
        Top Market Movers · 24h
      </div>
      <div className="cp grid-2">
        <div className="lcard featured">
          <div className="lcard-bolts">
            <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
              <polyline
                points="2,0 2,80 9,115 2,145 2,300"
                stroke="var(--lightning)"
                strokeWidth="2"
                fill="none"
              />
              <polyline
                points="398,0 398,65 391,105 398,135 391,185 398,235 398,300"
                stroke="var(--lightning)"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          </div>
          <div className="lcard-title">🟢 Top Gainers</div>
          <MoverRows items={gainers} color="var(--up)" />
        </div>

        <div className="lcard">
          <div className="lcard-bolts">
            <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
              <polyline
                points="2,0 2,80 9,115 2,145 2,300"
                stroke="var(--lightning)"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          </div>
          <div className="lcard-title">🔴 Top Losers</div>
          <MoverRows items={losers} color="var(--down)" />
        </div>
      </div>
    </>
  );
}
