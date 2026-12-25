import json
import unittest
from pathlib import Path

from backend.dataset_analysis import analyze_dataset


class DatasetAnalysisTests(unittest.TestCase):
    def test_bundled_csv(self):
        data_dir = Path(__file__).resolve().parents[1] / "data"
        path = data_dir / "BTC-USD 5 years Dec 2018-Dec2023.csv"
        profile = analyze_dataset(path.read_bytes(), path.name)
        self.assertEqual((profile["rows"], profile["column_count"]), (1827, 7))
        self.assertEqual((profile["missing_cells"], profile["duplicate_rows"]), (0, 0))
        close = next(column for column in profile["columns"] if column["name"] == "Close")
        self.assertEqual(sum(item["count"] for item in close["distribution"]), 1827)

    def test_mixed_data_and_quality(self):
        csv = b"Date,Amount,Label\n2024-01-01,1,red\n2024-01-02,3,blue\n2024-01-02,3,blue\n2024-01-03,,green\n"
        profile = analyze_dataset(csv, "mixed.csv")
        date, amount, label = profile["columns"]
        self.assertEqual(profile["duplicate_pct"], 25)
        self.assertEqual(amount["missing_pct"], 25)
        self.assertEqual(date["earliest"], "2024-01-01")
        self.assertAlmostEqual(amount["stats"]["mean"], 7 / 3)
        self.assertEqual(amount["stats"]["median"], 3)
        self.assertAlmostEqual(amount["stats"]["std"], 1.154700538)
        self.assertEqual(label["categories"][0], {"label": "blue", "count": 2})

    def test_quoted_empty_cell_and_multiline_field(self):
        empty = analyze_dataset(b'value\n""\n', "empty-cell.csv")
        self.assertEqual((empty["rows"], empty["missing_cells"]), (1, 1))
        multiline = analyze_dataset(b'\nname,value\n\n"first\nsecond",3\nthird,1\n', "multiline.csv")
        self.assertEqual(multiline["rows"], 2)

    def test_numeric_extremes_remain_json_serializable(self):
        csv = b"wide,narrow\n1e308,1.0\n-1e308,1.0000000000000002\ninf,1.0\n"
        profile = analyze_dataset(csv, "extremes.csv")
        self.assertEqual(profile["columns"][0]["non_finite"], 1)
        self.assertEqual(sum(item["count"] for item in profile["columns"][0]["distribution"]), 2)
        json.dumps(profile, allow_nan=False)

    def test_invalid_csv(self):
        for content in (b"", b"A,B\n1,2,3", b"A,A\n1,2", b'A\n"unfinished', b"X\n\xff", b"X\n\0"):
            with self.subTest(content=content), self.assertRaises(ValueError):
                analyze_dataset(content, "invalid.csv")


if __name__ == "__main__":
    unittest.main()
