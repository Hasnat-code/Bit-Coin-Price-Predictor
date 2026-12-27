# AIC354 BTC Predictor

Muhammad Hasnat Imtiaz | fa24-bse-081 | BSE-C

NeuralQuant estimates the BTC-USD close for the day after the last observation. The supplied data ends on 1 December 2023, so the dashboard forecasts 2 December 2023. Flask serves the React frontend and runs the saved models locally.

## Run on Windows

Extract the ZIP and open PowerShell in the folder containing this README. Use 64-bit Python 3.13. The ZIP includes the built frontend. Install dependencies once before the lab.

```powershell
$btcPython = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python313\python.exe'
& $btcPython -m venv .venv-integration
.\.venv-integration\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv-integration\Scripts\python.exe -m flask --app backend.app run --host 127.0.0.1 --port 5000
```

Open [the local dashboard](http://127.0.0.1:5000/). If Python is installed elsewhere, adjust `$btcPython`. On subsequent starts run the Flask command only. Use Ctrl+C to stop. For a source checkout without built assets or after editing React, use Node.js 22 and run `npm.cmd ci --prefix frontend` followed by `npm.cmd run build --prefix frontend`.

## Demo and reproduction

1. Change the chart period and select **Predict Next Close**. Select any of the five fitted models or Ensemble. Check the price, forecast marker and model comparison. The chart period controls the historical view.
2. Compare the 1.00x range with a 2.50x scenario. The slider scales the standardized volatility feature for tabular models and raw volatility for the reliability rule. The LSTM keeps its original inputs. Only baseline forecasts have evaluated ranges.
3. Open **Test Metrics** and expand the evidence below the table. Compare validation and test RMSE and inspect the sample counts and errors for each reliability group. Use **Analysis** to inspect the dataset.
4. Open [the executed notebook](notebook/AIC354_BTC_Forecasting.ipynb) for all figures and results. To rerun it, use `.\.venv-integration\Scripts\python.exe -m pip install -r notebook\requirements.txt` and `.\.venv-integration\Scripts\python.exe -m jupyterlab` from the project root. Run all cells with RETRAIN set to False. The optional training branch writes a separate experiment directory.

## Prediction and evaluation

The regression target is log(Close[t+1] / Close[t]). Each individual price equals Close[t] times the exponential of its predicted return. The 16 features describe returns, volume, rolling volatility, moving averages and intraday movement. Training uses 1,263 rows, validation 271 and test 271 in date order. The scaler uses training rows only. Ridge, Random Forest, XGBoost and SVR use the current row. The saved LSTM uses the seven rows ending at t-1, which costs a day of information. Flask and the notebook share backend/forecasting.py. Scoring drops seven warm-up rows per evaluation partition for every model.

Ridge had the lowest validation RMSE among individual models. On 264 test dates it achieved USD 621.90 RMSE versus USD 625.76 for persistence. Persistence achieved better MAE and MAPE. Ridge directional accuracy was 51.89%. These results describe one historical period.

## Advanced research contributions

### Combining forecasts

The application averages five predicted USD prices with weights proportional to inverse validation RMSE. Validation RMSE fell from Ridge's USD 597.84 to USD 588.24 for the ensemble. On test the ensemble narrowly beat the equal mean (USD 628.71 versus USD 629.03) and trailed Ridge. It beat Ridge in absolute error on 116 of 264 days. Weight fitting reuses validation dates, so validation performance can be optimistic. If TensorFlow is unavailable, Flask reports LSTM as unavailable, renormalizes the other four weights and suppresses the interval. [Hyndman and Athanasopoulos, Forecasting: Principles and Practice, section 13.4](https://otexts.com/fpp3/practical.html)

### Evaluating forecast uncertainty

Model disagreement and recent volatility flag unusual conditions. Ridge's Low group had USD 789.39 RMSE across only nine dates. High and Moderate had USD 656.14 and USD 582.15 respectively. These labels are heuristic and cannot be interpreted as probabilities. The method adapts the idea of disagreement to five different model families. [Lakshminarayanan, Pritzel and Blundell, 2017](https://arxiv.org/abs/1612.01474)

For each model the notebook estimates a 90% target range from ordered absolute validation log errors divided by trailing volatility. Flask rescales that quantile by today's volatility around the selected forecast. The Ridge range covered 235 of 264 test closes (89.02%). Its average width was USD 2,146.13, compared with USD 2,593.48 and 94.32% coverage for a constant log-width range. The narrower range missed more closes. Serial dependence and validation reuse limit any coverage claim. [Angelopoulos and Bates, A Gentle Introduction to Conformal Prediction](https://arxiv.org/abs/2107.07511)

## Accounts and prediction history

Select **Sign up** or **Login** in the dashboard header. Once signed in, use **Save Current Prediction** at the bottom of the dashboard to save the displayed forecast with an optional note. **Download .txt Log** exports the signed-in account's saved forecasts. Account and history data are stored locally under `data/`. The previous shared log is kept separately because its manually entered identities cannot establish ownership.

## Dataset analysis

In **Analysis**, select the bundled BTC-USD dataset or upload a UTF-8, comma-separated CSV with a header, then select **Analyze Dataset**. Files can contain up to 10 MB, 250 columns, and one million cells. The report shows the raw dataset's dimensions, types, missing values, duplicates, descriptive statistics, category frequencies, date ranges, distributions, and quality observations. Standard deviation uses the sample definition. The built-in historical charts use the model-ready BTC-USD history. Uploaded data is processed for the current report and forecast requests continue to use the bundled data.

Run the application tests from the project root.

```powershell
.\.venv-integration\Scripts\python.exe -m unittest discover -s backend
```

## Sources and acknowledgments

The bundled CSV contains 1,827 original daily records. To retrieve it, choose Download raw file on the linked page and keep its original filename under data/. [BTC-USD historical data](https://github.com/Riya-hiwanj/Cryptocurrency-Price-Prediction-Using-LSTM-GRU-/blob/main/BTC-USD%205%20years%20Dec%202018-Dec2023.csv)

The implementation uses Flask, React, Vite, NumPy, pandas, scikit-learn, XGBoost, TensorFlow/Keras, joblib and Matplotlib. OpenAI Codex assisted with the rubric review, prediction alignment, validation, notebook and interface updates, research references, evaluation, testing and packaging.
