import json
import math
import sqlite3
from contextlib import closing
from datetime import date, datetime, timezone
from io import BytesIO
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request, send_file, send_from_directory
from werkzeug.exceptions import RequestEntityTooLarge

if __package__:
    from .auth import auth_bp, current_account_email
    from .dataset_analysis import MAX_FILE_BYTES, analyze_dataset
else:
    from auth import auth_bp, current_account_email
    from dataset_analysis import MAX_FILE_BYTES, analyze_dataset

BASE_DIR = Path(__file__).resolve().parent.parent
ART_DIR = BASE_DIR / "ml_artifacts"
CSV_PATH = BASE_DIR / "data" / "BTC-USD 5 years Dec 2018-Dec2023.csv"
FRONTEND_DIR = BASE_DIR / "frontend" / "dist"
USER_HISTORY_DB = BASE_DIR / "data" / "prediction_history.sqlite3"
RELIABILITY_LABELS = {"High", "Moderate", "Low (High Dispersion / Volatility)"}

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
app.register_blueprint(auth_bp)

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
@app.get("/login")
@app.get("/signup")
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
    history = {
        "dates": df["Date"].dt.strftime("%Y-%m-%d").tolist(),
        "close": [round(float(v), 2) for v in df["Close"]],
        "vol_21d": [round(float(v), 5) for v in df["vol_21d"]],
    }
    if request.args.get("include_ohlcv") == "1":
        for column in ("Open", "High", "Low", "Volume"):
            history[column.lower()] = df[column].tolist()
        history["close"] = df["Close"].tolist()
    return jsonify(history)


@app.route("/api/dataset/analyze", methods=["GET", "POST"])
def dataset_analysis():
    if request.method == "GET":
        try:
            return jsonify(analyze_dataset(CSV_PATH.read_bytes(), CSV_PATH.name))
        except (OSError, ValueError):
            app.logger.exception("Could not analyze the bundled dataset.")
            return jsonify({"error": "The bundled dataset could not be analyzed."}), 500

    # Permit multipart headers in addition to the per-file limit.
    request.max_content_length = MAX_FILE_BYTES + 64 * 1024
    try:
        upload = request.files.get("file")
        if upload is None or not upload.filename:
            return jsonify({"error": "Select a CSV file to analyze."}), 400
        filename = Path(upload.filename.replace("\\", "/")).name
        if Path(filename).suffix.lower() != ".csv":
            return jsonify({"error": "Only comma-separated CSV files are supported."}), 415
        content = upload.stream.read(MAX_FILE_BYTES + 1)
        if len(content) > MAX_FILE_BYTES:
            raise RequestEntityTooLarge
        return jsonify(analyze_dataset(content, filename))
    except RequestEntityTooLarge:
        return jsonify({"error": "CSV files must be 10 MB or smaller."}), 413
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400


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


def validate_history_record(payload, email):
    if not isinstance(payload, dict):
        raise ValueError("Expected a JSON object.")
    prediction = payload.get("prediction")
    if not isinstance(prediction, dict):
        raise ValueError("A prediction snapshot is required.")

    note = payload.get("note", "")
    if not isinstance(note, str) or len(note) > 500 or any(0xD800 <= ord(char) <= 0xDFFF for char in note):
        raise ValueError("Note must be valid text up to 500 characters.")

    as_of = prediction.get("as_of_date")
    try:
        if not isinstance(as_of, str) or date.fromisoformat(as_of).isoformat() != as_of:
            raise ValueError
    except ValueError:
        raise ValueError("Forecast date must be a valid YYYY-MM-DD date.") from None

    model = prediction.get("selected_model")
    if not isinstance(model, str) or model not in (*SKLEARN_MODELS, "LSTM", "Ensemble"):
        raise ValueError("Select a supported model.")
    reliability = prediction.get("reliability")
    if not isinstance(reliability, str) or reliability not in RELIABILITY_LABELS:
        raise ValueError("Select a valid reliability classification.")

    snapshot = {"as_of_date": as_of, "selected_model": model}
    for key, lower, upper in (
        ("last_close", 0, None),
        ("predicted_next_close", 0, None),
        ("predicted_change_pct", None, None),
        ("volatility_multiplier", 0.5, 2.5),
    ):
        value = prediction.get(key)
        if type(value) not in (int, float) or abs(value) > 1e308 or not math.isfinite(value):
            raise ValueError(f"{key} must be a finite number.")
        if (lower is not None and value < lower) or (upper is not None and value > upper):
            raise ValueError(f"{key} is outside its allowed range.")
        snapshot[key] = value
    snapshot["reliability"] = reliability
    return {
        "saved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "user": {"email": email, "note": note.strip()},
        "prediction": snapshot,
    }


def history_response(data, status=200):
    response = jsonify(data)
    response.headers["Cache-Control"] = "no-store"
    return response, status


@app.route("/api/user-history", methods=["GET", "POST"])
@app.get("/api/user-history/download", defaults={"download": True})
def user_history(download=False):
    email = current_account_email()
    if email is None:
        return history_response({"error": "Log in to access your prediction history."}, 401)

    record = None
    if request.method == "POST":
        try:
            record = validate_history_record(request.get_json(silent=True), email)
        except ValueError as exc:
            return history_response({"error": str(exc)}, 400)

    try:
        with closing(sqlite3.connect(USER_HISTORY_DB)) as db, db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS predictions (
                    id INTEGER PRIMARY KEY, owner TEXT NOT NULL, record TEXT NOT NULL
                )
            """)
            db.execute("CREATE INDEX IF NOT EXISTS predictions_owner ON predictions (owner, id)")
            if record is not None:
                db.execute(
                    "INSERT INTO predictions (owner, record) VALUES (?, ?)",
                    (email, json.dumps(record, ensure_ascii=False)),
                )
                return history_response({"record": record}, 201)
            rows = db.execute(
                "SELECT record FROM predictions WHERE owner = ? ORDER BY id DESC", (email,),
            ).fetchall()
    except sqlite3.Error:
        app.logger.exception("Could not access account prediction history.")
        return history_response({"error": "Could not access your prediction history."}, 500)

    if not download:
        return history_response({"entries": [json.loads(row[0]) for row in rows]})

    log = BytesIO("".join(f"{row[0]}\n" for row in rows).encode("utf-8"))
    response = send_file(
        log, mimetype="text/plain", as_attachment=True,
        download_name="prediction_history.txt", conditional=False, etag=False,
    )
    response.headers["Cache-Control"] = "no-store"
    return response


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
