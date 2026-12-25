# AboutThis — AIC354 BTC-USD Predictor (NeuralQuant)

This document is a complete technical reference for the **AIC354 BTC-USD Predictor (NeuralQuant)** project. It covers the dataset, feature engineering, machine learning models, mathematical formulas, evaluation metrics, backend APIs, authentication, and frontend architecture so any assistant or developer can understand the full system context.

---

## 1. Project Overview

- **Name:** NeuralQuant (`aic354-btc-predictor`)
- **Goal:** Forecast the **next-day BTC-USD closing price** using historical daily OHLCV data, machine learning models, a volatility scenario simulator, and an interactive web dashboard.
- **Tech Stack:**
  - **Frontend:** React 18 + Vite (`frontend/`), plain CSS with custom design tokens (`Outfit` font, `#F5F6F8` background, `#FF6B35` primary orange).
  - **Backend:** Python + Flask (`backend/app.py`, `backend/auth.py`, `backend/dataset_analysis.py`).
  - **ML / Data:** `scikit-learn==1.6.1`, `xgboost`, `tensorflow` (Keras LSTM), `pandas`, `numpy`, `joblib`.
- **Dataset:** `data/BTC-USD 5 years Dec 2018-Dec2023.csv` (daily BTC-USD OHLCV data from December 2018 to December 2023).

---

## 2. Data Cleaning & Target Variable

In `backend/app.py` (`load_featured_df()`):
1. Reads `CSV_PATH`, strips column names, parses `Date` to datetime, and drops rows with missing `Date`, `Open`, `High`, `Low`, `Close`, or `Volume`.
2. Sorts chronologically by `Date`, removes duplicate dates, and keeps only valid positive rows where `Open > 0`, `High > 0`, `Low > 0`, `Close > 0`, `Volume > 0`, and `High >= Low`.
3. Drops warm-up rows containing `NaN` in any of the 16 engineered features.

### Forecast Target Formula
At the end of day $t$, models predict the **next-day log return**:
$$r_{t+1} = \ln\left(\frac{\text{Close}_{t+1}}{\text{Close}_t}\right)$$

The predicted next-day closing price in USD is:
$$\widehat{\text{Close}}_{t+1} = \text{Close}_t \times \exp(\hat{r}_{t+1})$$

The implied percentage change is:
$$\text{Change (\%)} = \left(\exp(\hat{r}_{t+1}) - 1\right) \times 100$$

---

## 3. Feature Engineering (16 Features)

All 16 features are strictly past-only (computed from day $t$ and earlier) in the exact order listed in `ml_artifacts/feature_cols.json`:

| # | Feature | Group | Exact Formula |
|---|---|---|---|
| 1 | `ret_1d` | Returns | $\frac{\text{Close}_t - \text{Close}_{t-1}}{\text{Close}_{t-1}}$ |
| 2 | `log_ret_1d` | Returns | $\ln\left(\frac{\text{Close}_t}{\text{Close}_{t-1}}\right)$ |
| 3 | `ret_3d` | Returns | $\frac{\text{Close}_t - \text{Close}_{t-3}}{\text{Close}_{t-3}}$ |
| 4 | `ret_7d` | Returns | $\frac{\text{Close}_t - \text{Close}_{t-7}}{\text{Close}_{t-7}}$ |
| 5 | `hl_pct` | Intraday Range | $\frac{\text{High}_t - \text{Low}_t}{\text{Close}_t}$ |
| 6 | `oc_pct` | Intraday Range | $\frac{\text{Close}_t - \text{Open}_t}{\text{Open}_t}$ |
| 7 | `vol_chg_1d` | Volume | $\frac{\text{Volume}_t - \text{Volume}_{t-1}}{\text{Volume}_{t-1}}$ ($\pm\infty \to \text{NaN}$) |
| 8 | `ma_7_ratio` | Moving Avg Ratio | $\frac{\text{Close}_t}{\text{SMA}_7(\text{Close})_t} - 1$ |
| 9 | `ma_21_ratio` | Moving Avg Ratio | $\frac{\text{Close}_t}{\text{SMA}_{21}(\text{Close})_t} - 1$ |
| 10 | `vol_7d` | Volatility | Sample std dev of `log_ret_1d` over trailing 7 days |
| 11 | `vol_21d` | Volatility | Sample std dev of `log_ret_1d` over trailing 21 days |
| 12 | `ret_lag_1` | Lagged Returns | `log_ret_1d` shifted by 1 day ($r_{t-1}$) |
| 13 | `ret_lag_2` | Lagged Returns | `log_ret_1d` shifted by 2 days ($r_{t-2}$) |
| 14 | `ret_lag_3` | Lagged Returns | `log_ret_1d` shifted by 3 days ($r_{t-3}$) |
| 15 | `ret_lag_5` | Lagged Returns | `log_ret_1d` shifted by 5 days ($r_{t-5}$) |
| 16 | `ret_lag_7` | Lagged Returns | `log_ret_1d` shifted by 7 days ($r_{t-7}$) |

All 16 features are standardized using the pre-fitted `ml_artifacts/scaler_X.pkl` (`StandardScaler`: $z = \frac{x - \mu}{\sigma}$).

---

## 4. Machine Learning Models — Deep Technical Breakdown

The project uses **5 distinct ML algorithms**, **1 weighted Ensemble**, and **1 Naive Persistence baseline**:

### 4.1 How the Dataset is Prepared & Split for Training
- **Chronological (Time-Series) Split:** Unlike random shuffling (which causes future data leakage in financial time series), the dataset (`BTC-USD 5 years Dec 2018-Dec2023.csv`) is ordered strictly by `Date` and split chronologically into **Train**, **Validation**, and **Held-Out Test** periods.
- **No Data Leakage:** Every feature at row $t$ uses only data from day $t$ and earlier. The target is the next day's log return $r_{t+1} = \ln(\text{Close}_{t+1} / \text{Close}_t)$.
- **Feature Scaling (`scaler_X.pkl`):** A `StandardScaler` is fit **only on the training set** to compute each feature's mean $\mu_j$ and standard deviation $\sigma_j$, then applied to validation, test, and live inference inputs:
  $$z_{t,j} = \frac{x_{t,j} - \mu_j}{\sigma_j}$$
- **Two Input Shapes:**
  - **Tabular Models (Ridge, Random Forest, XGBoost, SVR):** Take a 2D matrix of shape `(1, 16)` — the 16 scaled features of the latest day $t$.
  - **Sequence Model (LSTM):** Takes a 3D tensor of shape `(1, 7, 16)` — a sliding window of the **7 consecutive days** `[t-6, t-5, ..., t]` with all 16 scaled features per day.

---

### 4.2 How Each Algorithm Works & Predicts

#### 1. Ridge Regression (`ml_artifacts/ridge_model.pkl`) — **Best Performing Model**
- **Type:** L2-regularized linear regression.
- **Training Objective:** Finds weights $\mathbf{w} \in \mathbb{R}^{16}$ and bias $b$ that minimize squared error plus an L2 penalty to prevent overfitting on correlated financial features:
  $$\min_{\mathbf{w}, b} \sum_{i=1}^{N_{\text{train}}} \left(r_{i+1} - (\mathbf{w}^\top \mathbf{z}_i + b)\right)^2 + \alpha \|\mathbf{w}\|_2^2$$
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{Ridge}} = \mathbf{w}^\top \mathbf{z}_t + b$$
- **Why it performs best here:** Daily BTC-USD log returns have a low signal-to-noise ratio. Linear shrinkage ($\alpha \|\mathbf{w}\|_2^2$) dampens noisy features instead of memorizing random market fluctuations, giving Ridge the **lowest held-out RMSE (`$621.90`)** and **highest Directional Accuracy (`51.89%`)**.

#### 2. Random Forest (`ml_artifacts/rf_model.pkl`) — **2nd Best RMSE**
- **Type:** Bagged ensemble of decision trees (`RandomForestRegressor`).
- **How it works:** Trains $B$ independent decision trees on bootstrap samples of the training data, splitting on subsets of the 16 scaled features to capture nonlinear interactions (e.g., high volatility + negative momentum).
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{RF}} = \frac{1}{B} \sum_{b=1}^{B} T_b(\mathbf{z}_t)$$

#### 3. XGBoost (`ml_artifacts/xgb_model.pkl`)
- **Type:** Gradient Boosted Decision Trees (`XGBRegressor`).
- **How it works:** Builds trees sequentially—each new tree $f_k$ is trained to predict the residual errors left by the previous trees, regularized by tree depth and leaf weights.
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{XGB}} = \sum_{k=1}^{K} f_k(\mathbf{z}_t)$$

#### 4. Support Vector Regression — SVR (`ml_artifacts/svr_model.pkl`)
- **Type:** Kernel-based regression (`SVR`).
- **How it works:** Maps the 16 scaled features into a higher-dimensional space via a kernel $K(\mathbf{z}_i, \mathbf{z}_t)$ and fits a flat function within an $\epsilon$-insensitive tube, ignoring small noise errors inside $\epsilon$.
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{SVR}} = \sum_{i \in \text{SV}} (\alpha_i - \alpha_i^*) K(\mathbf{z}_i, \mathbf{z}_t) + b$$

#### 5. LSTM (`ml_artifacts/lstm_model.keras`)
- **Type:** Long Short-Term Memory recurrent neural network (TensorFlow/Keras).
- **How it works:** Processes the 7-day sequence $(\mathbf{z}_{t-6}, \dots, \mathbf{z}_t)$ step-by-step using forget, input, and output gates to maintain a cell state $c_t$ and hidden state $h_t$, capturing short-term temporal ordering across the week.
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{LSTM}} = \text{Dense}\big(\text{LSTM}(\mathbf{z}_{t-6:t})\big)$$

#### 6. Validation-Weighted Ensemble (`ml_artifacts/ensemble_weights.json`)
- **How weights are derived:** Each base model $m$ is evaluated on the validation set; its weight is proportional to its **inverse validation RMSE** ($w_m \propto 1 / \text{RMSE}_{\text{val}, m}$), normalized so $\sum_m w_m = 1$:
  - `Ridge`: `0.20693177395814616`
  - `Random Forest`: `0.20552111174427576`
  - `XGBoost`: `0.20152624411804135`
  - `LSTM`: `0.2001754737432496`
  - `SVR`: `0.18584539643628717`
- **Inference Formula:**
  $$\hat{r}_{t+1}^{\text{ens}} = \sum_{m} w_m \, \hat{r}_{t+1}^{(m)}$$

#### 7. Naive Persistence Baseline ($y_t$)
- **Formula:** $\hat{y}_{t+1} = y_t$ (assumes tomorrow's price equals today's price, i.e., $\hat{r}_{t+1} = 0$).
- Used as the benchmark to verify whether ML models beat a zero-return random-walk guess.

---

## 5. How Output is Calculated & Compared Against Actuals

### Step-by-Step Prediction Pipeline (`POST /api/predict`)
1. Take the latest cleaned row $t$ (and rows $t-6 \dots t$ for LSTM).
2. Scale all 16 features using `scaler_X.pkl`.
3. If `volatility_multiplier` $\neq 1.0$, multiply the standardized `vol_21d` column by `volatility_multiplier` for the tabular models.
4. Each model outputs a predicted log return $\hat{r}_{t+1}$.
5. Convert log return to USD price:
   $$\widehat{\text{Close}}_{t+1} = \text{Close}_t \times \exp(\hat{r}_{t+1})$$

### Comparing Predicted vs Actual & Calculating Errors
When evaluating on the held-out test set of $N$ days, each predicted USD price $\hat{y}_i = \widehat{\text{Close}}_i$ is compared against the actual USD price $y_i = \text{Close}_i$ (with error $e_i = y_i - \hat{y}_i$):

1. **Mean Absolute Error — MAE ($):**
   $$\text{MAE} = \frac{1}{N}\sum_{i=1}^{N} |y_i - \hat{y}_i|$$
   *Measures average dollar miss regardless of direction.*

2. **Root Mean Squared Error — RMSE ($):**
   $$\text{RMSE} = \sqrt{\frac{1}{N}\sum_{i=1}^{N} (y_i - \hat{y}_i)^2}$$
   *Penalizes large price misses more heavily than MAE; used as the primary model-selection metric.*

3. **Mean Absolute Percentage Error — MAPE (%):**
   $$\text{MAPE} = \frac{100}{N}\sum_{i=1}^{N} \left|\frac{y_i - \hat{y}_i}{y_i}\right|$$
   *Measures average relative error as a percentage of the actual BTC price.*

4. **Directional Accuracy (%):**
   $$\text{Dir Acc} = \frac{100}{N}\sum_{i=1}^{N} \mathbf{1}\Big[\text{sign}(\hat{y}_{i} - y_{i-1}) = \text{sign}(y_{i} - y_{i-1})\Big]$$
   *Measures how often the model correctly predicts whether BTC will go UP or DOWN the next day.*

### Recorded Held-Out Metrics (`ml_artifacts/model_metrics.csv`)
| Model | MAE ($) | RMSE ($) | MAPE (%) | Dir Acc (%) |
|---|---:|---:|---:|---:|
| **Ridge (Best RMSE & Dir Acc)** | **414.10** | **621.90** | **1.42** | **51.89** |
| Random Forest | 423.22 | 625.71 | 1.45 | 47.35 |
| Naive Persistence ($y_t$) | 411.79 | 625.76 | 1.41 | 0.00 |
| Ensemble (Val-Weighted) | 432.11 | 628.71 | 1.48 | 48.11 |
| XGBoost | 440.13 | 652.03 | 1.51 | 48.48 |
| LSTM | 481.58 | 674.00 | 1.65 | 48.86 |
| SVR | 518.38 | 704.40 | 1.78 | 49.62 |

---

## 6. Volatility Scenario & Reliability Guard

- **Volatility Multiplier** (`0.5x` to `2.5x`, default `1.0x`):
  - Scales the standardized `vol_21d` feature in the latest row for tabular models (`Ridge`, `Random Forest`, `XGBoost`, `SVR`). `LSTM` uses its original unscaled-multiplier 7-row window.
  - Also scales raw `vol_21d` to compute `effective_vol_21d`.
- **Model Dispersion:** Population standard deviation of available base-model predicted log returns:
  $$\sigma_{\text{disp}} = \text{std}\left(\{\hat{r}_m\}\right)$$
- **Reliability Classification:**
  - **High:** $\sigma_{\text{disp}} < 0.004$ and `effective_vol_21d` $< 0.035$ (3.5%)
  - **Moderate:** Not High, and $\sigma_{\text{disp}} < 0.012$ and `effective_vol_21d` $< 0.06$ (6%)
  - **Low (`Low (High Dispersion / Volatility)`):** All other cases.

---

## 7. Backend Architecture (`backend/`)

### `backend/app.py`
Serves the built React app (`frontend/dist`) on `/`, `/login`, and `/signup`, and exposes:
- `GET /api/metrics` — Returns `model_metrics.csv`, `ensemble_weights.json`, and `recommended_model` (`"Ridge"`).
- `GET /api/history?limit=180&include_ohlcv=1` — Returns cleaned historical dates, close prices, `vol_21d`, and optional OHLCV arrays.
- `POST /api/predict` — Accepts `{ model, volatility_multiplier, row_index }`, runs all available models, computes ensemble & reliability, and returns predicted prices/returns.
- `GET / POST /api/dataset/analyze` — Analyzes either the bundled CSV (`GET`) or an uploaded UTF-8 CSV up to 10 MB (`POST`) via `backend/dataset_analysis.py`.
- `GET / POST /api/user-history` & `GET /api/user-history/download` — Reads, appends, and downloads JSON-lines prediction logs in `data/user_prediction_history.txt`.

### `backend/auth.py`
Blueprint mounted at `/api/auth` using Python standard library `hashlib.scrypt` (`n=16384, r=8, p=1, dklen=32`), 16-byte random per-user salts (`secrets.token_bytes(16)`), and `hmac.compare_digest`:
- `GET /api/auth/session` — Validates `nq_session` `HttpOnly` cookie against SHA-256 hashed tokens in `data/auth_sessions.json`.
- `POST /api/auth/signup` — Validates email & password (8–128 chars, at least 1 letter & 1 number), stores salted scrypt hash in `data/auth_users.json`, and sets session cookie.
- `POST /api/auth/login` — Verifies credentials (neutral `"Invalid email or password."` on failure), supports `remember_me` (30-day TTL vs 24-hour default).
- `POST /api/auth/logout` — Revokes session token and clears cookie.

---

## 8. Frontend Architecture (`frontend/src/`)

- **Entry & Routing:** `main.jsx` + `App.jsx` (supports `/`, `/login`, `/signup` with `AuthScreen.jsx` and `Topbar.jsx` pill controls).
- **Dashboard & Charts:** `DashboardTab.jsx`, `ForecastPanel.jsx`, `PredictionHistory.jsx`, `Sidebar.jsx`, `Topbar.jsx`, `Footer.jsx`.
- **Analysis:** `AnalysisTab.jsx` and `DatasetAnalysis.jsx`.
- **Auth UI:** `AuthScreen.jsx` + `styles/auth.css` featuring a responsive two-panel card with a 180-degree 3D Y-axis flip between Login and Sign Up, `prefers-reduced-motion` support, and dark/light theme support via `styles/tokens.css`.
