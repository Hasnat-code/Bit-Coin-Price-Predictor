# AIC354 BTC-USD forecasting and analysis

## Data and forecast target

The dashboard uses the bundled daily BTC-USD OHLCV CSV. It sorts observations by date, removes duplicate dates and invalid rows, and discards the warm-up rows that lack engineered features. The dashboard charts the last 30 to 1,800 requested observations, subject to availability. The history window controls the chart view. Forecasts use the latest eligible observation in the dataset.

At the end of day `t`, the models estimate the next-day log return, `log(Close[t+1] / Close[t])`. The backend converts the estimate to USD using `Close[t] * exp(predicted_log_return)`. The change KPI gives the implied percentage change from the last close. The chart marks the single next-day estimate using a dashed connector.

## 16 engineered features

The groups below follow the order in [feature_cols.json](ml_artifacts/feature_cols.json). Every feature is strictly past-only relative to the next-day target. Each row uses observations available by its own close, including that day's completed OHLCV bar and trailing windows. Lagged returns use earlier rows. This alignment is leakage-free with respect to the next-day target. Tabular inference uses the exact artifact order and the saved train-fitted scaler.

| Group | Features | Definition |
| --- | --- | --- |
| Returns (4) | `ret_1d`, `log_ret_1d`, `ret_3d`, `ret_7d` | Simple close-to-close returns over 1, 3, and 7 observations, plus the one-day log return. |
| Intraday range (2) | `hl_pct`, `oc_pct` | `(High - Low) / Close` and `(Close - Open) / Open`. |
| Volume (1) | `vol_chg_1d` | One-day simple percentage change in volume, expressed as a fraction. |
| Moving-average ratios (2) | `ma_7_ratio`, `ma_21_ratio` | Close divided by its trailing 7- or 21-observation simple moving average, minus one. |
| Volatility (2) | `vol_7d`, `vol_21d` | Trailing 7- and 21-observation sample standard deviations of daily log returns, in daily units. |
| Lag features (5) | `ret_lag_1`, `ret_lag_2`, `ret_lag_3`, `ret_lag_5`, `ret_lag_7` | One-day log returns shifted back by 1, 2, 3, 5, and 7 observations. |

## Models and evaluation

| Model | Role |
| --- | --- |
| Ridge | Regularized linear regression. The dashboard defaults to Ridge because it has the lowest held-out USD RMSE in the runtime metrics CSV. |
| Random Forest | Bagged regression trees for nonlinear tabular relationships. |
| XGBoost | Boosted regression trees for nonlinear tabular relationships. |
| SVR | Support vector regression on scaled tabular features. |
| LSTM | Recurrent model using a scaled seven-row window with shape `(1, 7, 16)`. |
| Ensemble | Weighted sum of available base-model log returns using the saved inverse-validation-RMSE weights. When a base model is missing, its term is omitted and the other saved weights keep their original values. |

The comparison panel shows current per-model price estimates. The chronological held-out table reports MAE, RMSE, MAPE, and directional accuracy and includes naive persistence as a benchmark. If TensorFlow or the LSTM artifact cannot load, the dashboard shows its current estimate as unavailable while still showing its saved held-out metrics.

## Volatility scenario and reliability

The multiplier ranges from `0.5x` to `2.5x`, with `1.0x` as the baseline. For Ridge, Random Forest, XGBoost, and SVR, it multiplies the **standardized** `vol_21d` feature in the latest input row used for prediction. The LSTM uses its original scaled seven-row window. The multiplier also scales **raw** `vol_21d` to compute the effective daily volatility shown in the dashboard. The ensemble can change through its tabular components.

Model dispersion is the population standard deviation of available base-model predicted log returns. The reliability label evaluates dispersion and effective 21-day volatility in this order, using unrounded values.

| Label | Rule |
| --- | --- |
| High | Dispersion `< 0.004` and effective volatility `< 0.035` (3.5%). |
| Moderate | High does not apply, dispersion `< 0.012`, and effective volatility `< 0.06` (6%). |
| Low | Every other case. The API returns `Low (High Dispersion / Volatility)`. |

The labels express a heuristic based on model agreement and recent volatility. They carry no calibrated probability.

## User prediction history

**Save Current Prediction** explicitly appends a UTC-timestamped record to `data/user_prediction_history.txt`. Each line is human-readable JSON containing the user's name, email or ID, optional note, forecast as-of date, model, last close, predicted close, predicted percentage change, multiplier, and reliability. The page displays the most recent entries and offers the full text log as a download. The timestamp identifies when the user saved the record, and the as-of date identifies the observation used for the forecast. Together with the model and scenario settings, these fields support academic demo and viva traceability after a page refresh or app restart.

The log is local to the Flask instance and shared by its users. The demo uses a single plain-text file and has no account system. Ordinary forecast requests do not write to the log.

## Limitations and metrics provenance

This is an academic demo only. It provides historical, one-day model estimates and is not financial advice. The bundled dataset is fixed, the volatility control is a feature sensitivity scenario, and held-out results apply to the recorded test period. Ridge has the lowest runtime test RMSE, while naive persistence has slightly lower MAE and MAPE in that same artifact.

[model_metrics.csv](ml_artifacts/model_metrics.csv) is the source used by `/api/metrics` and the dashboard. The historical submission in [Question.md](Question.md) lists earlier values for the ensemble (RMSE $634.28 versus $628.71 in the runtime CSV) and LSTM ($769.68 versus $674.00). The checked-in [notebook](notebook/AIC354_BTC_Forecasting.ipynb) has no cells or saved outputs to independently reconcile those versions.

The saved scikit-learn estimators use version 1.6.1. Loading them with newer incompatible releases can prevent Flask from starting. The saved XGBoost model loaded with XGBoost 3.5.0 in the Windows smoke test.
