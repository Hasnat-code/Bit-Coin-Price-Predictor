const modelSelect = document.getElementById("modelSelect");
const volSlider = document.getElementById("volSlider");
const volLabel = document.getElementById("volLabel");
const windowSelect = document.getElementById("windowSelect");
const predictBtn = document.getElementById("predictBtn");

let historyCache = { dates: [], close: [] };

volSlider.addEventListener("input", () => {
  volLabel.textContent = `${Number(volSlider.value).toFixed(2)}x`;
});

async function loadMetrics() {
  const res = await fetch("/api/metrics");
  const data = await res.json();
  const tbody = document.querySelector("#metricsTable tbody");
  tbody.innerHTML = data.metrics
    .map(
      (r) => `<tr>
        <td>${r.Model}</td>
        <td>${r["MAE ($)"]}</td>
        <td>${r["RMSE ($)"]}</td>
        <td>${r["MAPE (%)"]}</td>
        <td>${r["Dir Acc (%)"]}</td>
      </tr>`
    )
    .join("");
}

async function loadHistory() {
  const limit = windowSelect.value;
  const res = await fetch(`/api/history?limit=${limit}`);
  historyCache = await res.json();
}

function drawChart(forecastPrice) {
  const canvas = document.getElementById("priceChart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const prices = [...historyCache.close, forecastPrice];
  const minP = Math.min(...prices) * 0.98;
  const maxP = Math.max(...prices) * 1.02;
  const pad = 36;

  const xAt = (i) => pad + (i / Math.max(prices.length - 1, 1)) * (w - pad * 2);
  const yAt = (p) => h - pad - ((p - minP) / Math.max(maxP - minP, 1)) * (h - pad * 2);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  historyCache.close.forEach((p, i) => {
    const x = xAt(i), y = yAt(p);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const lastX = xAt(historyCache.close.length - 1);
  const lastY = yAt(historyCache.close.at(-1));
  const nextX = xAt(prices.length - 1);
  const nextY = yAt(forecastPrice);

  ctx.strokeStyle = "#f97316";
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(nextX, nextY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#f97316";
  ctx.beginPath();
  ctx.arc(nextX, nextY, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "12px system-ui";
  ctx.fillText(`Min: $${minP.toFixed(0)}`, 8, h - 10);
  ctx.fillText(`Max: $${maxP.toFixed(0)}`, 8, 18);
  ctx.fillText(`Forecast: $${forecastPrice.toFixed(2)}`, nextX - 95, Math.max(nextY - 10, 18));
}

async function runPrediction() {
  const res = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: modelSelect.value,
      volatility_multiplier: Number(volSlider.value),
    }),
  });
  const d = await res.json();

  document.getElementById("summaryBox").innerHTML = `
    <p>As of <strong>${d.as_of_date}</strong> — Last Close: <strong>$${d.last_close.toLocaleString()}</strong></p>
    <p><strong>${d.selected_model}</strong> Next-Day Forecast: <strong>$${d.predicted_next_close.toLocaleString()}</strong> (${d.predicted_change_pct}%)</p>
    <p>Ridge Ref: $${d.ridge_reference_close.toLocaleString()} | Ensemble Ref: $${d.ensemble_reference_close.toLocaleString()}</p>
  `;

  const badgeClass = d.reliability.startsWith("High")
    ? "badge-high"
    : d.reliability.startsWith("Moderate")
    ? "badge-mod"
    : "badge-low";

  document.getElementById("guardBox").innerHTML = `
    <p>Reliability: <span class="${badgeClass}">${d.reliability}</span></p>
    <p>Model Dispersion (std log-ret): <code>${d.model_dispersion}</code></p>
    <p>Effective 21d Volatility: <code>${d.effective_vol_21d}</code></p>
    <p>Gate Note: Ridge leads held-out test RMSE; equal-ish ensemble is kept as a secondary reference.</p>
  `;

  drawChart(d.predicted_next_close);
}

predictBtn.addEventListener("click", async () => {
  await loadHistory();
  await runPrediction();
});
windowSelect.addEventListener("change", async () => {
  await loadHistory();
  await runPrediction();
});

(async () => {
  await loadMetrics();
  await loadHistory();
  await runPrediction();
})();