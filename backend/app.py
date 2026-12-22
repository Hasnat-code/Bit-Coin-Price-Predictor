import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent.parent
ART_DIR = BASE_DIR / "ml_artifacts"
CSV_PATH = BASE_DIR / "data" / "BTC-USD 5 years Dec 2018-Dec2023.csv"
FRONTEND_DIR = BASE_DIR / "frontend"

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")

with open(ART_DIR / "feature_cols.json", encoding="utf-8") as f:
    FEATURE_COLS = json.load(f)
with open(ART_DIR / "ensemble_weights.json", encoding="utf-8") as f:
    ENSEMBLE_WEIGHTS = json.load(f)

scaler_X = joblib.load(ART_DIR / "scaler_X.pkl")
SKLEARN_MODELS = {
    "Ridge": joblib.load(ART_DIR / "ridge_model.pkl"),
    "Random Forest": joblib.load(ART_DIR / "rf_model.pkl"),
    "XGBoost": joblib.load(ART_DIR / "xgb_model.pkl"),
    "SVR": joblib.load(ART_DIR / "svr_model.pkl"),
}

try:
    import tensorflow as tf
    LSTM_MODEL = tf.keras.models.load_model(ART_DIR / "lstm_model.keras")
except Exception:
    LSTM_MODEL = None


def load_featured_df() -> pd.DataFrame:
    df = pd.read_csv(CSV_PATH)
    df.columns = [c.strip() for c in df.columns]
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df = df.dropna(subset=["Date", "Open", "High", "Low", "Close", "Volume"])
    df = df.sort_values("Date").drop_duplicates(subset=["Date"]).reset_index(drop=True)
    df = df[
        (df["Open"] > 0) & (df["High"] > 0) & (df["Low"] > 0)
        & (df["Close"] > 0) & (df["Volume"] > 0) & (df["High"] >= df["Low"])
    ].reset_index(drop=True)

    close = df["Close"].astype(float)
    df["ret_1d"] = close.pct_change()
    df["log_ret_1d"] = np.log(close / close.shift(1))
    df["ret_3d"] = close.pct_change(3)
    df["ret_7d"] = close.pct_change(7)
    df["hl_pct"] = (df["High"] - df["Low"]) / close
    df["oc_pct"] = (df["Close"] - df["Open"]) / df["Open"]
    df["vol_chg_1d"] = df["Volume"].pct_change().replace([np.inf, -np.inf], np.nan)
    df["ma_7_ratio"] = close / close.rolling(7).mean() - 1.0
    df["ma_21_ratio"] = close / close.rolling(21).mean() - 1.0
    df["vol_7d"] = df["log_ret_1d"].rolling(7).std()
    df["vol_21d"] = df["log_ret_1d"].rolling(21).std()
    for lag in [1, 2, 3, 5, 7]:
        df[f"ret_lag_{lag}"] = df["log_ret_1d"].shift(lag)

    return df.dropna(subset=FEATURE_COLS).reset_index(drop=True)


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/api/metrics")
def get_metrics():
    metrics_df = pd.read_csv(ART_DIR / "model_metrics.csv")
    return jsonify({
        "metrics": metrics_df.to_dict(orient="records"),
        "ensemble_weights": ENSEMBLE_WEIGHTS,
        "recommended_model": "Ridge",
    })


@app.get("/api/history")
def get_history():
    limit = max(30, min(int(request.args.get("limit", 180)), 1800))
    df = load_featured_df().tail(limit)
    return jsonify({
        "dates": df["Date"].dt.strftime("%Y-%m-%d").tolist(),
        "close": [round(float(v), 2) for v in df["Close"]],
        "vol_21d": [round(float(v), 5) for v in df["vol_21d"]],
    })


@app.post("/api/predict")
def predict():
    payload = request.get_json(force=True) or {}
    model_name = payload.get("model", "Ridge")
    vol_mult = float(payload.get("volatility_multiplier", 1.0))
    lookback_idx = payload.get("row_index", None)

    clean = load_featured_df()
    if len(clean) < 7:
        return jsonify({"error": "Insufficient rows after feature engineering."}), 400

    idx = len(clean) - 1 if lookback_idx is None else max(6, min(int(lookback_idx), len(clean) - 1))
    win_df = clean.iloc[idx - 6 : idx + 1]
    X_win = scaler_X.transform(win_df[FEATURE_COLS])

    X_sim = X_win.copy()
    if "vol_21d" in FEATURE_COLS:
        vol_col = FEATURE_COLS.index("vol_21d")
        X_sim[:, vol_col] = X_sim[:, vol_col] * vol_mult
    X_last = X_sim[-1:]

    preds_ret = {name: float(model.predict(X_last)[0]) for name, model in SKLEARN_MODELS.items()}
    if LSTM_MODEL is not None:
        preds_ret["LSTM"] = float(LSTM_MODEL.predict(X_win[None, :, :], verbose=0)[0][0])

    ens_ret = sum(float(ENSEMBLE_WEIGHTS.get(k, 0.0)) * v for k, v in preds_ret.items())
    chosen_ret = ens_ret if model_name == "Ensemble" else preds_ret.get(model_name, preds_ret["Ridge"])

    last_close = float(clean["Close"].iloc[idx])
    last_vol = float(clean["vol_21d"].iloc[idx]) * vol_mult
    pred_close = last_close * float(np.exp(chosen_ret))

    # Part C.1: Prediction Reliability & Regime Guard
    dispersion = float(np.std(list(preds_ret.values())))
    if dispersion < 0.004 and last_vol < 0.035:
        reliability = "High"
    elif dispersion < 0.012 and last_vol < 0.06:
        reliability = "Moderate"
    else:
        reliability = "Low (High Dispersion / Volatility)"

    # Part C.2: Model-Gate Advisory (highlights when Ridge beats equal-ish ensemble)
    ridge_price = last_close * float(np.exp(preds_ret["Ridge"]))
    ens_price = last_close * float(np.exp(ens_ret))

    return jsonify({
        "as_of_date": str(clean["Date"].iloc[idx].date()),
        "last_close": round(last_close, 2),
        "selected_model": model_name,
        "volatility_multiplier": vol_mult,
        "predicted_next_close": round(pred_close, 2),
        "predicted_change_pct": round((np.exp(chosen_ret) - 1.0) * 100.0, 3),
        "ridge_reference_close": round(ridge_price, 2),
        "ensemble_reference_close": round(ens_price, 2),
        "model_dispersion": round(dispersion, 6),
        "effective_vol_21d": round(last_vol, 5),
        "reliability": reliability,
        "all_model_prices": {
            k: round(last_close * float(np.exp(v)), 2) for k, v in preds_ret.items()
        },
        "all_model_returns": {k: round(v, 6) for k, v in preds_ret.items()},
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)