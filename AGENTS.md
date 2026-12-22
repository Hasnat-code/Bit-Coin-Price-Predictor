# AGENTS.md - AIC354 BTC-USD Forecasting Project

## Purpose

This repository is a small, local, end-to-end Bitcoin next-day close forecasting demo.

- Goal: predict the next-day BTC-USD close from the latest historical observations.
- Target: next-day log return, `log(Close[t+1] / Close[t])`.
- Price conversion: `predicted_close = current_close * exp(predicted_log_return)`.
- The application is Flask plus plain HTML/CSS/JavaScript. It does not use a separate frontend build tool.
- This project is primarily an academic demo; it is not an investment or production trading system.

The assignment context and viva requirements are in `Question.md`. The short setup overview is in `README.md`.

## Repository Layout

```text
aic354-btc-predictor/
├── backend/
│   ├── app.py                  # Flask API and model inference
│   └── requirements.txt        # Python dependencies
├── frontend/
│   ├── index.html              # Main page and control elements
│   ├── app.js                  # Fetches APIs and draws the canvas chart
│   └── styles.css              # Dark local UI theme
├── data/
│   └── BTC-USD 5 years Dec 2018-Dec2023.csv
├── ml_artifacts/
│   ├── feature_cols.json       # Exact tabular feature name/order
│   ├── scaler_X.pkl            # Train-fitted StandardScaler
│   ├── ridge_model.pkl
│   ├── rf_model.pkl
│   ├── xgb_model.pkl
│   ├── svr_model.pkl
│   ├── lstm_model.keras
│   ├── ensemble_weights.json
│   └── model_metrics.csv
├── notebook/
│   └── AIC354_BTC_Forecasting.ipynb
├── README.md
├── Question.md
└── AGENTS.md
```

Do not treat `.venv/` as source code. It may exist locally and should not be committed or modified by normal source changes.

## Run Locally

Run commands from the project root:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
python backend\app.py
```

Open `http://127.0.0.1:5000/`.

The Flask server:

- listens on `127.0.0.1:5000`;
- enables debug mode;
- serves `frontend/` as static assets;
- serves the application itself through `GET /`;
- reloads CSV and feature-engineers it for every prediction/history request.

There is no package/build step for the frontend. Browser JavaScript loads from `frontend/app.js`.

## Data and Feature Contract

The source CSV is an OHLCV file with these relevant columns:

```text
Date, Open, High, Low, Close, Adj Close, Volume
```

Rows are sorted by date and duplicate dates are removed. `load_featured_df()` in `backend/app.py`:

1. parses `Date`;
2. removes invalid or missing OHLCV rows;
3. requires positive OHLCV values and `High >= Low`;
4. calculates returns and stationary ratios;
5. creates lag features;
6. drops rows with missing engineered features.

The authoritative feature list and order is `ml_artifacts/feature_cols.json`:

- `ret_1d`
- `log_ret_1d`
- `ret_3d`
- `ret_7d`
- `hl_pct`
- `oc_pct`
- `vol_chg_1d`
- `ma_7_ratio`
- `ma_21_ratio`
- `vol_7d`
- `vol_21d`
- `ret_lag_1`
- `ret_lag_2`
- `ret_lag_3`
- `ret_lag_5`
- `ret_lag_7`

All tabular model inputs must use this exact list and the saved `scaler_X.pkl`. If an item is added, renamed, or reordered, update both the notebook/artifact generation and the backend contract, otherwise inference will fail or silently predict against wrong columns.

The features are past-only and lagged. Do not introduce future-looking values into an aligned training row or inference row.

## Model and Ensemble Behavior

`backend/app.py` loads these models:

| UI name | Artifact |
| --- | --- |
| Ridge | `ridge_model.pkl` |
| Random Forest | `rf_model.pkl` |
| XGBoost | `xgb_model.pkl` |
| SVR | `svr_model.pkl` |
| LSTM | `lstm_model.keras` |
| Ensemble | inverse-validation-RMSE weights in `ensemble_weights.json` |

The sklearn models receive a scaled 16-feature vector for the latest row. The LSTM receives a 7-row scaled feature window with shape `(1, 7, 16)`.

The ensemble is:

```text
sum(weight[k] * predicted_log_return[k])
```

Ridge is the recommended and default model because the held-out metrics currently identify it as the lowest-RMSE model. The ensemble remains a secondary comparison.

Held-out metrics used by the live `/api/metrics` endpoint come directly from `ml_artifacts/model_metrics.csv`. Do not infer metrics from source code or hard-code a second copy in the UI. Treat the CSV as the runtime authority.

There are historical metric differences in `Question.md`: that document contains older/submitted values, while `model_metrics.csv` is what the running app exposes. Before updating or documenting metrics, compare and reconcile the notebook outputs and CSV rather than overwriting them blindly.

## API Contract

### `GET /`

Returns `frontend/index.html`.

### `GET /api/history?limit=N`

- `limit` is clamped to `30..1800`; default is `180`.
- Returns:

```json
{
  "dates": ["YYYY-MM-DD"],
  "close": [4214.67],
  "vol_21d": [0.01234]
}
```

### `GET /api/metrics`

Returns the metrics CSV records, ensemble weights, and:

```json
{"recommended_model": "Ridge"}
```

### `POST /api/predict`

Request body:

```json
{
  "model": "Ridge",
  "volatility_multiplier": 1.0,
  "row_index": null
}
```

`row_index` is optional and is used to evaluate a historical row. It is internally clamped to `[6, len(clean)-1]`.

Returns:

- `as_of_date`
- `last_close`
- `selected_model`
- `volatility_multiplier`
- `predicted_next_close`
- `predicted_change_pct`
- Ridge and ensemble reference prices
- cross-model `model_dispersion`
- effective 21-day volatility
- reliability classification
- per-model prices and log returns

Reliability rules in the backend are:

- `High`: model dispersion `< 0.004` and effective 21-day volatility `< 0.035`
- `Moderate`: dispersion `< 0.012` and volatility `< 0.06`
- otherwise: `Low (High Dispersion / Volatility)`

Volatility simulation scales the latest tabular `vol_21d` value by `0.5..2.5` in the UI. It affects sklearn predictions and the displayed effective volatility. The LSTM input is currently not transformed by this multiplier. Preserve or explicitly redesign this behavior when changing the backend contract.

## Frontend Behavior

`frontend/app.js` owns all browser data flow:

- initial load fetches metrics, history, and a prediction;
- model and history selections trigger prediction refreshes;
- the volatility slider updates its label and is used in prediction requests;
- `drawChart()` plots historical closes plus an orange forecast marker on a canvas;
- metrics are injected into `#metricsTable tbody`;
- no external JavaScript chart or UI library is used.

Element IDs referenced by JavaScript are in `frontend/index.html`. If renaming controls or output containers, update both files together.

## Notebook and Training

`notebook/AIC354_BTC_Forecasting.ipynb` is the training, evaluation, and artifact-generation record.

When retraining:

- keep chronological train/validation/test splits; do not use random shuffles;
- use a train-only `StandardScaler`;
- fit models only on training data;
- preserve leakage-free past-only features;
- use a fixed random seed (currently `42`);
- retain LSTM 7-row windows;
- regenerate all artifacts consistently;
- reload/save all serialized models and verify inference after export;
- update runtime metrics and JSON files, not only the notebook.

The notebook and code may use XGBoost with a compatible fallback. Any retraining changes must account for XGBoost/sklearn/TensorFlow package compatibility.

## Modification Guidelines

- Make surgical changes. This is a small project with no test suite or package-level abstractions.
- Keep absolute project paths out of source code. Use `BASE_DIR`-relative paths in `backend/app.py`.
- Preserve the exact JSON keys and model names consumed by the frontend.
- Add API validation if user input handling is expanded. Current prediction payload parsing should be treated as a prototype rather than hardened production code.
- Do not alter `feature_cols.json` independently of preprocessing and retraining.
- Do not replace the chronological holdout method with random train/test splitting.
- Do not claim a model is accurate beyond the documented metrics or substitute optimistic prose for limitation notes.
- Do not commit `.venv`, credentials, downloaded secrets, or generated environment files.
- Use ASCII text unless an existing file already requires a symbol; prices and UI content can remain plain text.

## Verification

There is currently no automated test directory or test runner. Minimum smoke checks after backend changes:

1. Start Flask with `python backend\app.py`.
2. Open `http://127.0.0.1:5000/`.
3. Confirm `/api/metrics` returns records.
4. Confirm `/api/history?limit=180` returns dates, closes, and volatility values.
5. POST a request to `/api/predict` with `Ridge` and `volatility_multiplier: 1.0`.
6. Try all model names; if TensorFlow is unavailable or LSTM loading fails, the UI should continue returning sklearn predictions.
7. Confirm a page refresh reaches the metrics, history, and prediction sections.

Example Windows PowerShell smoke request:

```powershell
$body = @{
    model = "Ridge"
    volatility_multiplier = 1.0
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:5000/api/predict" -Method Post -ContentType "application/json" -Body $body
```

For artifact changes, reload the Flask process and verify:

- all `.pkl` files load with `joblib`;
- `lstm_model.keras` loads through Keras/TensorFlow or is handled as unavailable;
- feature count matches `feature_cols.json`;
- scaler input and model input shapes agree;
- the metrics CSV has the expected model column names.
