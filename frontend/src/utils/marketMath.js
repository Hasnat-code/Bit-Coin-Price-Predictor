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
  const prevWeek = n > 7 ? hist[n - 8].close : current;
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
    trend = 'Bull Market';
    trendColor = 'green';
  } else if (current < e200 && e50 < e200) {
    trend = 'Bear Market';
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
          ? 'Bullish Surge'
          : 'Bearish Dump';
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
    let zoneKey = 'atl';
    if (r.close >= p90) {
      zoneLabel = 'ATH Zone';
      zoneKey = 'ath';
    } else if (r.close >= p75) {
      zoneLabel = 'High';
      zoneKey = 'high';
    } else if (r.close >= p25) {
      zoneLabel = 'Normal';
      zoneKey = 'normal';
    } else if (r.close >= p10) {
      zoneLabel = 'Low';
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

export function formatUSD(val) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const abs = Math.abs(val);
  const decimals = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  return `$${Number(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
