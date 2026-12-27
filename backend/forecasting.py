"""Feature and prediction conventions shared by Flask and the evaluation notebook."""
import numpy as np
import pandas as pd


WINDOW = 7


def prepare_features(raw, feature_cols):
    df = raw.copy()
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

    return df.dropna(subset=feature_cols).reset_index(drop=True)


def base_returns(x, indices, models, lstm, multiplier=1.0, vol_index=None):
    """Predict returns at each origin t. The saved LSTM was fit on rows t-7 to t-1."""
    latest = x[indices].copy()
    if multiplier != 1.0:
        latest[:, vol_index] *= multiplier
    returns = {name: model.predict(latest) for name, model in models.items()}
    if lstm is not None:
        sequences = np.stack([x[i - WINDOW:i] for i in indices])
        returns["LSTM"] = lstm.predict(sequences, verbose=0).ravel()
    return returns


def combine_prices(prices, weights):
    # Renormalize the remaining weights if TensorFlow is unavailable.
    total = sum(weights[name] for name in prices)
    return sum(weights[name] * value for name, value in prices.items()) / total


def reliability_label(dispersion, volatility):
    if dispersion < 0.004 and volatility < 0.035:
        return "High"
    if dispersion < 0.012 and volatility < 0.06:
        return "Moderate"
    return "Low (High Dispersion / Volatility)"


def price_band(price, volatility, factor):
    half_width = volatility * factor
    return price * np.exp(-half_width), price * np.exp(half_width)
