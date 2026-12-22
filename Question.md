# BTC-USD Next-Day Price Forecasting System (AIC354)

**Course:** AIC354 — Machine Learning Fundamentals (Lab Final Project)

**Instructor:** Sir Fraz Aslam

**Student:** Muhammad Hasnat Imtiaz (`fa24-bse-081`, Section `BSE-C`)

**Submission Deadline:** Saturday, December 26, 2026

---

## Project Overview

This project implements an end-to-end, locally executable cryptocurrency price forecasting system on **BTC-USD 5 years Dec 2018-Dec2023.csv** (1,827 daily OHLCV records from `2018-12-01` to `2023-12-01`, zero missing or duplicate dates). After auditing and rejecting single-timestamp snapshot datasets (`CryptocurrencyData.csv` and `Cryptocurrency Prices Dataset v1.csv`) as invalid for sequential forecasting, the pipeline cleans the chronological series, engineers 16 leakage-free stationary features, predicts next-day log returns (`log(Close_{t+1} / Close_t)`), maps back via `Close_t * exp(pred_ret)`, trains five distinct model families on a chronological `70/15/15` split, and serves real predictions through a Flask backend and browser UI.

---

## Rubric Requirements Traceability Table

| Rubric ID & Requirement | Weight | Status | Implementation in This Project | Verification & Evidence |
| --- | --- | --- | --- | --- |
| **A.1 Problem & Dataset Selection** | 2 | Implemented | Defined next-day `BTC-USD` close forecasting via log returns on 1,827 original daily rows (`2018-12-01` to `2023-12-01`); rejected snapshot CSVs | Verified row count (`1,827 > 1,000`), date continuity, and zero synthetic inflation in Colab Cell 2 |
| **A.2 Data Preprocessing** | 4 | Implemented | Parsed `Date`, deduplicated/sorted ascending, filtered positive OHLC/Volume (`High >= Low`), engineered 16 past-only features, fit `StandardScaler` on train only | Zero `NaN`/infinite values post-alignment; train-only scaler exported as `ml_artifacts/scaler_X.pkl` |
| **A.3 Exploratory Data Analysis** | 4 | Implemented | Generated 5 distinct plots: Close + MA50/MA200 trend, log-return histogram, 21-day volatility, volume vs. ` | log_ret_1d |
| **A.4 Model Development** | 6 | Implemented | Trained 5 distinct families on aligned chronological splits: **Ridge** (val-tuned `alpha`), **Random Forest**, **XGBoost** (`HistGradientBoosting` fallback), **SVR**, and **LSTM** (7-day window) | Reproducible seeds (`42`), artifacts saved in `ml_artifacts/`, reload sanity test passed |
| **A.5 Model Evaluation & Comparison** | 4 | Implemented | Evaluated all 5 models + `Ensemble (Val-Weighted)` against **Naive Persistence (`y_t`)** on MAE, RMSE, MAPE, and Directional Accuracy + bar chart | **Ridge** leads RMSE (`$621.90`, `51.89%` Dir Acc); Naive edges MAE (`$411.79`); `ml_artifacts/model_metrics.csv` |
| **B. Interactive Web Application** | 10 | Implemented | Local Flask API (`backend/app.py`) + HTML/CSS/JS UI (`frontend/`) with model selector, history window, volatility multiplier slider, chart, and metrics table | Runs locally at `[http://127.0.0.1:5000](http://127.0.0.1:5000)` with live `/api/predict`, `/api/history`, and `/api/metrics` responses |
| **C.1 Advanced Feature — Prediction Reliability & Regime Guard** | 10 | Implemented | Computes cross-model log-return dispersion (`std`) and effective 21-day volatility to classify `High`, `Moderate`, or `Low` reliability | Returned in `/api/predict` (`model_dispersion`, `effective_vol_21d`, `reliability`) and rendered in `guardBox` |
| **C.2 Advanced Feature — Model-Gate & Volatility Simulator** | 10 | Implemented | Scales `vol_21d` via `volatility_multiplier` (`0.50x–2.50x`) and surfaces `Ridge` vs. `Ensemble` reference prices to guard against weaker-model drag | Demonstrates in live demo why validation-weighted ensemble (`$634.28` RMSE) trails `Ridge` (`$621.90`) |
| **Submission & Demo Readiness** | — | Implemented | Organized folder layout with notebook, CSV, `ml_artifacts/`, Flask backend, frontend, `README.md`, and offline requirements | Packaged as `fa24-bse-081.zip` for local laptop execution during lab viva |

---

## Verified Test Results (Held-Out Chronological Slice)

| Model | MAE ($) | RMSE ($) | MAPE (%) | Dir Acc (%) | Role / Notes |
| --- | --- | --- | --- | --- | --- |
| **Ridge** | 414.10 | **621.90** | 1.42 | **51.89** | Primary selected model (lowest RMSE, >50% direction) |
| **Random Forest** | 423.22 | 625.71 | 1.45 | 47.35 | Bagged tree baseline |
| **Naive Persistence (`y_t`)** | **411.79** | 625.76 | **1.41** | 0.00 | Benchmark (`y_pred == y_t`; zero sign change by definition) |
| **Ensemble (Val-Weighted)** | 434.67 | 634.28 | 1.49 | 49.62 | Inverse-RMSE weights (`~0.187–0.208`, sum = `1.0`) |
| **XGBoost** | 440.13 | 652.03 | 1.51 | 48.48 | Gradient-boosted trees |
| **SVR** | 518.38 | 704.40 | 1.78 | 49.62 | RBF kernel regressor |
| **LSTM** | 576.57 | 769.68 | 1.99 | 50.00 | 7-day sequence recurrent model |

---

## Folder Structure

```text
fa24-bse-081/
├── backend/
│   ├── app.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── ml_artifacts/
│   ├── scaler_X.pkl
│   ├── ridge_model.pkl
│   ├── rf_model.pkl
│   ├── xgb_model.pkl
│   ├── svr_model.pkl
│   ├── lstm_model.keras
│   ├── feature_cols.json
│   ├── ensemble_weights.json
│   └── model_metrics.csv
├── data/
│   └── BTC-USD 5 years Dec 2018-Dec2023.csv
├── eda_plots/
├── notebook/
│   └── AIC354_BTC_Forecasting.ipynb
└── README.md

```

---

## Local Setup & Viva Runbook

1. Create and activate a Python environment, then install dependencies:
```bash
pip install -r backend/requirements.txt

```


2. Start the local server (from the project root):
```bash
python backend/app.py

```


3. Open `[http://127.0.0.1:5000](http://127.0.0.1:5000)` in a browser and verify:
* Selecting **Ridge** vs. **Ensemble** updates the forecast and displays the Gate Guard note.
* Moving the **Volatility Multiplier** slider from `1.00x` to `2.50x` changes `effective_vol_21d` and reliability status.
* The metrics table matches `ml_artifacts/model_metrics.csv`.



---

## Viva Limitations & Academic Integrity Notes

* **Honest ensemble behavior:** Near-equal inverse-RMSE validation weights allowed `SVR` and `LSTM` to pull the test ensemble (`$634.28` RMSE) behind `Ridge` (`$621.90`), motivating the Gate Guard feature.
* **Market noise:** Daily crypto returns remain close to a random walk, so beating `Naive Persistence` on RMSE by `$3.86` with `51.89%` directional accuracy is reported transparently rather than overstated.
* **Individual submission:** All code, training artifacts, and web integrations are prepared for individual demonstration and modification during the viva.