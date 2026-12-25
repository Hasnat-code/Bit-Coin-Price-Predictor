# NeuralQuant — React Frontend

Clean fintech dashboard UI in HTML, CSS, and JavaScript (React) inside `frontend/`, matching the modern light two-column dashboard layout while preserving every NeuralQuant project feature (including Light/Dark theme toggle, auth, coin search & directory, RSI signal, LSTM prediction, validation charts/table, prediction history, and Deep Historical Analysis).

## Structure

- `index.html` — HTML entry point (`Inter` + `Space Mono` fonts)
- `src/styles/` — Modular CSS files:
  - `tokens.css` — Light (default) & Dark theme CSS variables
  - `animations.css` — Keyframes (`blink`, `spin`, etc.)
  - `global.css` — App shell, buttons, inputs, tabs, alerts, progress bars
  - `login.css` — Sign In / Register card styles
  - `sidebar.css` — Slim left icon rail navigation
  - `dashboard.css` — Sticky header, live ticker strip, asset header, 4 KPI cards, chart card, 4×2 market movers grid, sticky right details panel, LSTM prediction/validation cards, footer
  - `analysis.css` — Deep Historical Analysis cards, heatmap, and paginated record table
- `src/data/coinsData.js` — Cryptocurrency directory & 24h gainers/losers
- `src/utils/marketMath.js` — Technical indicators, OHLCV generator, LSTM mock prediction, validation, and analysis calculations
- `src/utils/storage.js` — `localStorage` auth & prediction history persistence
- `src/components/` — `LoginPage`, `Sidebar`, `Topbar`, `DetailsPanel`, `SvgCharts`, `DashboardTab`, `AnalysisTab`, `Footer`

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

Default seeded accounts (matching `../users.txt`):
- `jutt` / `8712`
- `ali` / `1287`
- `sherry` / `102`
Or register a new account on the **Register** tab.
