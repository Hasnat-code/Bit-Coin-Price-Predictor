import math
import unittest
from unittest.mock import patch

from backend import app as server


class ForecastTests(unittest.TestCase):
    def setUp(self):
        self.client = server.app.test_client()

    def test_prediction_input(self):
        for payload in ([], {"model": "Unknown"}, {"row_index": 1.5},
                        {"volatility_multiplier": "invalid"}, {"volatility_multiplier": 3}):
            with self.subTest(payload=payload):
                self.assertEqual(self.client.post("/api/predict", json=payload).status_code, 400)
        self.assertEqual(self.client.get("/api/history?limit=x").status_code, 400)

    def test_original_training_window_and_price_average(self):
        if server.LSTM_MODEL is None:
            self.skipTest("TensorFlow unavailable")
        data = server.load_featured_df()
        i = len(data) - 2
        x = server.scaler_X.transform(data[server.FEATURE_COLS])
        price = data.Close.iloc[i]
        estimates = {
            name: price * math.exp(model.predict(x[i:i+1])[0])
            for name, model in server.SKLEARN_MODELS.items()
        }
        sequence = x[i-7:i][None, :, :]
        estimates["LSTM"] = price * math.exp(server.LSTM_MODEL.predict(sequence, verbose=0)[0, 0])
        expected = sum(server.ENSEMBLE_WEIGHTS[k] * v for k, v in estimates.items())
        result = self.client.post("/api/predict", json={"row_index": i, "model": "Ensemble"}).json
        self.assertAlmostEqual(result["predicted_next_close"], expected, delta=0.01)
        for model, value in estimates.items():
            self.assertAlmostEqual(result["all_model_prices"][model], value, delta=0.01)
        low, high = result["price_interval"]
        self.assertLess(low, expected)
        self.assertGreater(high, expected)

    def test_scenario_and_missing_lstm(self):
        baseline = self.client.post("/api/predict", json={}).json
        scenario = self.client.post("/api/predict", json={"volatility_multiplier": 2.5}).json
        self.assertNotEqual(baseline["predicted_next_close"], scenario["predicted_next_close"])
        self.assertIsNone(scenario["price_interval"])
        with patch.object(server, "LSTM_MODEL", None):
            self.assertEqual(self.client.post("/api/predict", json={"model": "LSTM"}).status_code, 503)
            result = self.client.post("/api/predict", json={"model": "Ensemble"}).json
            prices = result["all_model_prices"].values()
            self.assertLessEqual(min(prices), result["predicted_next_close"])
            self.assertGreaterEqual(max(prices), result["predicted_next_close"])
            self.assertIsNone(result["price_interval"])
