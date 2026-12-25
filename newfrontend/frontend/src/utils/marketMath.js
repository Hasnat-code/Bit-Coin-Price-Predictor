// Deterministic historical OHLCV generator + technical & analysis utilities
// Mirrors dashboard.py and frontend.py calculations for instant pure-frontend execution.

function createRng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function generateHistoricalOHLCV(coin) {
  const rng = createRng(`${coin.symbol}-${coin.rank}`);
  const start = new Date('2020-01-01T00:00:00Z');
  const end = new Date();
  const rows = [];

  const anchorPrice = Math.max(coin.price || 1, 0.01);
  const baseVol = Math.max(coin.volume24h || 10000000, 100000);

  // First generate normalized price path, then scale so the final close matches coin.price
  const dayMs = 86400000;
  const totalDays = Math.max(365, Math.floor((end - start) / dayMs));
  const rawCloses = new Array(totalDays + 1);
  rawCloses[0] = 100;

  for (let i = 1; i <= totalDays; i += 1) {
    const cycle = Math.sin(i / 140) * 0.002 + Math.cos(i / 45) * 0.0015;
    const shock = (rng() - 0.492) * 0.055;
    const spike = rng() > 0.985 ? (rng() - 0.45) * 0.14 : 0;
    const ret = Math.max(-0.22, Math.min(0.24, cycle + shock + spike));
    rawCloses[i] = Math.max(2, rawCloses[i - 1] * (1 + ret));
  }

  // Adjust final 7 days slightly to reflect coin.d7 and coin.h24
  const lastIdx = rawCloses.length - 1;
  const scale = anchorPrice / rawCloses[lastIdx];

  for (let i = 0; i <= totalDays; i += 1) {
    const dt = new Date(start.getTime() + i * dayMs);
    const dateStr = dt.toISOString().slice(0, 10);
    let close = rawCloses[i] * scale;

    if (i === lastIdx - 1 && Number.isFinite(coin.h24)) {
      close = anchorPrice / (1 + coin.h24 / 100);
    }
    if (i === lastIdx) {
      close = anchorPrice;
    }

    const spread = 0.015 + rng() * 0.035;
    const open = i === 0 ? close * (1 + (rng() - 0.5) * 0.02) : rows[i - 1].close;
    const high = Math.max(open, close) * (1 + spread * rng());
    const low = Math.min(open, close) * (1 - spread * rng());
    const isAnomaly = rng() > 0.975;
    const volMult = isAnomaly ? 2.15 + rng() * 1.8 : 0.55 + rng() * 0.95;
    const volume = baseVol * volMult;

    rows.push({
      date: dateStr,
      open,
      high,
      low: Math.max(low, 0.0001),
      close,
      volume,
    });
  }

  return rows;
}

export function calculateRSI(closes, window = 14) {
  const rsi = new Array(closes.length).fill(null);
  if (closes.length <= window) return rsi;

  const gains = new Array(closes.length).fill(0);
  const losses = new Array(closes.length).fill(0);

  for (let i = 1; i < closes.length; i += 1) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains[i] = diff;
    else losses[i] = -diff;
  }

  for (let i = window; i < closes.length; i += 1) {
    let avgGain = 0;
    let avgLoss = 0;
    for (let j = i - window + 1; j <= i; j += 1) {
      avgGain += gains[j];
      avgLoss += losses[j];
    }
    avgGain /= window;
    avgLoss /= window;
    if (avgLoss === 0) {
      rsi[i] = 100;
    } else {
      const rs = avgGain / avgLoss;
      rsi[i] = 100 - 100 / (1 + rs);
    }
  }
  return rsi;
}

export function getSignal(rsiValue) {
  if (rsiValue < 30) return 'BUY';
  if (rsiValue > 70) return 'SELL';
  return 'HOLD';
}

export function getPriceChanges(hist) {
  const n = hist.length;
  const current = hist[n - 1].close;
  const prevDay = n >= 2 ? hist[n - 2].close : current;
  const prevWeek = n > 7 ? hist[n - 7].close : current;
  return {
    current,
    change24h: ((current - prevDay) / prevDay) * 100,
    change7d: ((current - prevWeek) / prevWeek) * 100,
  };
}

function computeEMA(values, span) {
  const k = 2 / (span + 1);
  const ema = new Array(values.length);
  ema[0] = values[0];
  for (let i = 1; i < values.length; i += 1) {
    ema[i] = values[i] * k + ema[i - 1] * (1 - k);
  }
  return ema;
}

export function getTrendAnalysis(hist) {
  const closes = hist.map((r) => r.close);
  const ema200 = computeEMA(closes, 200);
  const ema50 = computeEMA(closes, 50);
  const ema20 = computeEMA(closes, 20);
  const last = closes.length - 1;
  const current = closes[last];
  const e200 = ema200[last];
  const e50 = ema50[last];
  const e20 = ema20[last];

  let trend = '↔ Sideways / Consolidation';
  let trendColor = 'orange';
  if (current > e200 && e50 > e200) {
    trend = '🐂 Bull Market';
    trendColor = 'green';
  } else if (current < e200 && e50 < e200) {
    trend = '🐻 Bear Market';
    trendColor = 'red';
  }

  const above = current > e200;
  let streak = 0;
  for (let i = last; i >= 0; i -= 1) {
    if ((closes[i] > ema200[i]) === above) streak += 1;
    else break;
  }

  return {
    trend,
    trendColor,
    trendStrength: Math.abs((e20 - e50) / (e50 + 1e-10)) * 100,
    ema20: e20,
    ema50: e50,
    ema200: e200,
    emaStreakDays: streak,
    current,
  };
}

export function getAthAtl(hist) {
  let ath = -Infinity;
  let atl = Infinity;
  let athDate = '';
  let atlDate = '';

  for (const row of hist) {
    if (row.close > ath) {
      ath = row.close;
      athDate = row.date;
    }
    if (row.close < atl) {
      atl = row.close;
      atlDate = row.date;
    }
  }

  const current = hist[hist.length - 1].close;
  return {
    ath,
    atl,
    athDate,
    atlDate,
    pctFromAth: ((current - ath) / ath) * 100,
    pctFromAtl: ((current - atl) / atl) * 100,
    current,
  };
}

export function getSupportResistance(hist) {
  const closes = hist.map((r) => r.close);
  const current = closes[closes.length - 1];
  const localMax = [];
  const localMin = [];

  for (let i = 1; i < closes.length - 1; i += 1) {
    if (closes[i - 1] < closes[i] && closes[i + 1] < closes[i]) {
      if (closes[i] > current) localMax.push(closes[i]);
    }
    if (closes[i - 1] > closes[i] && closes[i + 1] > closes[i]) {
      if (closes[i] < current) localMin.push(closes[i]);
    }
  }

  const resistance = localMax
    .sort((a, b) => Math.abs(a - current) - Math.abs(b - current))
    .slice(0, 3);
  const support = localMin
    .sort((a, b) => Math.abs(a - current) - Math.abs(b - current))
    .slice(0, 3);

  return { current, resistance, support };
}

function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function getPriceZones(hist) {
  const sorted = hist.map((r) => r.close).sort((a, b) => a - b);
  const p10 = quantile(sorted, 0.1);
  const p25 = quantile(sorted, 0.25);
  const p75 = quantile(sorted, 0.75);
  const p90 = quantile(sorted, 0.9);

  const classify = (v) => {
    if (v >= p90) return 'ATH Zone';
    if (v >= p75) return 'High';
    if (v >= p25) return 'Normal';
    if (v >= p10) return 'Low';
    return 'ATL Zone';
  };

  const counts = {
    'ATH Zone': 0,
    High: 0,
    Normal: 0,
    Low: 0,
    'ATL Zone': 0,
  };

  const series = hist.map((r) => {
    const zone = classify(r.close);
    counts[zone] += 1;
    return { date: r.date, close: r.close, zone };
  });

  return { series, counts, totalDays: hist.length, p10, p25, p75, p90 };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getMonthlyPerformance(hist) {
  const monthEnds = new Map();
  for (const row of hist) {
    const ym = row.date.slice(0, 7);
    monthEnds.set(ym, row.close);
  }

  const keys = Array.from(monthEnds.keys()).sort();
  const entries = [];
  for (let i = 1; i < keys.length; i += 1) {
    const prev = monthEnds.get(keys[i - 1]);
    const curr = monthEnds.get(keys[i]);
    const ret = ((curr - prev) / prev) * 100;
    const [yrStr, moStr] = keys[i].split('-');
    entries.push({
      year: Number(yrStr),
      month: MONTH_NAMES[Number(moStr) - 1],
      monthNum: Number(moStr),
      returnPct: Number(ret.toFixed(2)),
    });
  }
  return entries;
}

export function getVolatilityAnalysis(hist) {
  const returns = new Array(hist.length).fill(null);
  for (let i = 1; i < hist.length; i += 1) {
    returns[i] = (hist[i].close - hist[i - 1].close) / hist[i - 1].close;
  }

  const volSeries = [];
  for (let i = 30; i < hist.length; i += 1) {
    const slice = returns.slice(i - 29, i + 1);
    const mean = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    const variance =
      slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (slice.length - 1);
    const vol = Math.sqrt(variance) * Math.sqrt(365) * 100;
    volSeries.push({ date: hist[i].date, volatility: vol });
  }
  return volSeries;
}

export function getVolumeAnomalies(hist) {
  const anomalies = [];
  for (let i = 29; i < hist.length; i += 1) {
    let sumVol = 0;
    for (let j = i - 29; j <= i; j += 1) {
      sumVol += hist[j].volume;
    }
    const ma30 = sumVol / 30;
    const ratio = hist[i].volume / (ma30 + 1e-10);
    if (ratio > 2.0) {
      const dir =
        i > 0 && hist[i].close > hist[i - 1].close
          ? '📈 Bullish Surge'
          : '📉 Bearish Dump';
      anomalies.push({
        date: hist[i].date,
        close: hist[i].close,
        volume: hist[i].volume,
        volRatio: ratio,
        direction: dir,
      });
    }
  }
  return anomalies.slice(-30);
}

export function buildEnrichedRecords(hist) {
  const closes = hist.map((r) => r.close);
  const sorted = [...closes].sort((a, b) => a - b);
  const p10 = quantile(sorted, 0.1);
  const p25 = quantile(sorted, 0.25);
  const p75 = quantile(sorted, 0.75);
  const p90 = quantile(sorted, 0.9);

  const rsiArr = calculateRSI(closes, 14);
  const ema20 = computeEMA(closes, 20);
  const ema50 = computeEMA(closes, 50);
  const ema200 = computeEMA(closes, 200);

  const records = [];
  for (let i = 0; i < hist.length; i += 1) {
    const r = hist[i];
    let bbUpper = null;
    let bbLower = null;
    let volMa20 = null;

    if (i >= 19) {
      let sumC = 0;
      let sumV = 0;
      for (let j = i - 19; j <= i; j += 1) {
        sumC += closes[j];
        sumV += hist[j].volume;
      }
      const sma20 = sumC / 20;
      let sq = 0;
      for (let j = i - 19; j <= i; j += 1) {
        sq += (closes[j] - sma20) ** 2;
      }
      const std20 = Math.sqrt(sq / 19);
      bbUpper = sma20 + 2 * std20;
      bbLower = sma20 - 2 * std20;
      volMa20 = sumV / 20;
    }

    const r1d = i >= 1 ? ((closes[i] - closes[i - 1]) / closes[i - 1]) * 100 : null;
    const r7d = i >= 7 ? ((closes[i] - closes[i - 7]) / closes[i - 7]) * 100 : null;

    let zoneLabel = 'ATL Zone';
    let zoneIcon = '🔴';
    let zoneKey = 'atl';
    if (r.close >= p90) {
      zoneLabel = 'ATH Zone';
      zoneIcon = '🚀';
      zoneKey = 'ath';
    } else if (r.close >= p75) {
      zoneLabel = 'High';
      zoneIcon = '📈';
      zoneKey = 'high';
    } else if (r.close >= p25) {
      zoneLabel = 'Normal';
      zoneIcon = '➡';
      zoneKey = 'normal';
    } else if (r.close >= p10) {
      zoneLabel = 'Low';
      zoneIcon = '📉';
      zoneKey = 'low';
    }

    const rsiVal = rsiArr[i];
    let rsiLabel = '—';
    if (rsiVal !== null) {
      if (rsiVal < 30) rsiLabel = 'Oversold';
      else if (rsiVal > 70) rsiLabel = 'Overbought';
      else rsiLabel = 'Neutral';
    }

    let trendLabel = '—';
    if (i >= 199) {
      if (r.close > ema20[i] && ema20[i] > ema50[i] && ema50[i] > ema200[i]) trendLabel = 'Strong Bull';
      else if (r.close > ema200[i]) trendLabel = 'Bull';
      else if (r.close < ema20[i] && ema20[i] < ema50[i] && ema50[i] < ema200[i]) trendLabel = 'Strong Bear';
      else if (r.close < ema200[i]) trendLabel = 'Bear';
      else trendLabel = 'Sideways';
    }

    let volLabel = '—';
    if (volMa20 && volMa20 > 0) {
      const ratio = r.volume / volMa20;
      if (ratio > 2.0) volLabel = 'Very High';
      else if (ratio > 1.3) volLabel = 'High';
      else if (ratio < 0.5) volLabel = 'Very Low';
      else volLabel = 'Normal';
    }

    records.push({
      date: r.date,
      year: Number(r.date.slice(0, 4)),
      open: r.open,
      high: r.high,
      low: r.low,
      close: r.close,
      zoneLabel,
      zoneIcon,
      zoneKey,
      rsi: rsiVal,
      rsiLabel,
      trendLabel,
      r1d,
      r7d,
      volLabel,
      bbUpper,
      bbLower,
    });
  }

  return records.reverse(); // Newest first
}

export function runSimulatedPrediction(hist, coin) {
  const lastClose = hist[hist.length - 1].close;
  const rsiArr = calculateRSI(hist.map((r) => r.close), 14);
  const latestRsi = rsiArr[rsiArr.length - 1] ?? 50;

  // Deterministic yet nuanced LSTM-like return projection from momentum + RSI mean reversion
  const ema10 = computeEMA(hist.map((r) => r.close), 10);
  const slope = (ema10[ema10.length - 1] - ema10[ema10.length - 5]) / ema10[ema10.length - 5];
  const rsiBias = ((50 - latestRsi) / 50) * 0.012;
  const rng = createRng(`${coin.symbol}-${hist.length}-${Date.now() % 97}`);
  const noise = (rng() - 0.48) * 0.018;
  const logRet = Math.max(-0.08, Math.min(0.08, slope * 0.4 + rsiBias + noise));
  const predictedPrice = lastClose * Math.exp(logRet);

  return {
    price: predictedPrice,
    pctChange: (predictedPrice / lastClose - 1) * 100,
  };
}

export function validateHistoryEntries(historyText) {
  if (!historyText) {
    return {
      mape: null,
      count: 0,
      compRows: [],
      message: '⚠ Not enough completed predictions yet. Please generate and wait for more predictions to complete.',
    };
  }

  const lines = historyText.split('\n');
  const rows = [];

  for (const line of lines) {
    if (!line.includes('Prediction:') || !line.includes('Actual:')) continue;
    if (line.includes('Pending')) continue;

    try {
      const parts = line.split('|');
      const coin = parts[1].trim();
      const predPart = parts.find((p) => p.includes('Prediction:'));
      const actualPart = parts.find((p) => p.includes('Actual:'));
      if (!predPart || !actualPart) continue;

      const predicted = parseFloat(predPart.split('Prediction:')[1].replace(/,/g, '').trim());
      const actual = parseFloat(actualPart.split('Actual:')[1].replace(/,/g, '').trim());
      if (!Number.isFinite(predicted) || !Number.isFinite(actual)) continue;

      const error = Math.abs(predicted - actual);
      const mape = (error / (actual + 1e-10)) * 100;
      rows.push({
        Coin: coin,
        Predicted: Number(predicted.toFixed(2)),
        Actual: Number(actual.toFixed(2)),
        Error: Number(error.toFixed(2)),
        MAPE: Number(mape.toFixed(2)),
      });
    } catch {
      // Skip malformed line
    }
  }

  if (rows.length === 0) {
    return {
      mape: null,
      count: 0,
      compRows: [],
      message: '⚠ Not enough completed predictions yet. Please generate and wait for more predictions to complete.',
    };
  }

  const overallMape = rows.reduce((sum, r) => sum + r.MAPE, 0) / rows.length;
  return {
    mape: overallMape,
    count: rows.length,
    compRows: rows,
  };
}

export function formatUSD(val) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const abs = Math.abs(val);
  const decimals = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  return `$${Number(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
