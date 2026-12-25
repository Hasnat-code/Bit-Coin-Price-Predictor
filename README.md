# AIC354 BTC Predictor

NeuralQuant forecasts the next daily BTC-USD close using the project's saved Ridge, Random Forest, XGBoost, SVR, LSTM, and ensemble models. Flask serves the React frontend and the forecasting APIs. The supplied design is in `newfrontend/frontend/`.

## Run on Windows

From the project root, with Python 3.13 and Node.js 22 or newer installed:

```powershell
$btcPython = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python313\python.exe'
& $btcPython -m venv .venv-integration
.\.venv-integration\Scripts\python.exe -m pip install -r backend\requirements.txt numpy==2.2.6 scipy==1.15.3 pandas==3.1.2 tensorflow==2.21.0 xgboost==3.5.0
npm.cmd ci --prefix frontend
npm.cmd run build --prefix frontend
.\.venv-integration\Scripts\python.exe -m flask --app backend.app run --host 127.0.0.1 --port 5000
```

Open http://127.0.0.1:5000/. If Python 3.13 is installed elsewhere, set `$btcPython` to its executable. Scikit-learn is pinned to the version used to export the saved estimators. For frontend development, start Flask and run `npm.cmd run dev --prefix frontend` in a second terminal. Vite proxies API requests to Flask.

## Accounts and prediction history

Select **Sign up** or **Login** in the dashboard header. Once signed in, use **Save Current Prediction** at the bottom of the dashboard to save the displayed forecast with an optional note. **Download .txt Log** exports the signed-in account's saved forecasts. Account and history data are stored locally under `data/`. The previous shared log is kept separately because its manually entered identities cannot establish ownership.

## Dataset analysis

In **Analysis**, select the bundled BTC-USD dataset or upload a UTF-8, comma-separated CSV with a header, then select **Analyze Dataset**. Files can contain up to 10 MB, 250 columns, and one million cells. The report shows the raw dataset's dimensions, types, missing values, duplicates, descriptive statistics, category frequencies, date ranges, distributions, and quality observations. Standard deviation uses the sample definition. The built-in historical charts use the model-ready BTC-USD history. Uploaded data is processed for the current report and forecast requests continue to use the bundled data.

Run the dataset regression tests with:

```powershell
.\.venv-integration\Scripts\python.exe -m unittest backend.test_dataset_analysis
```

The bundled [BTC-USD data](https://github.com/Riya-hiwanj/Cryptocurrency-Price-Prediction-Using-LSTM-GRU-/blob/main/BTC-USD%205%20years%20Dec%202018-Dec2023.csv) covers December 2018 to December 2023.
