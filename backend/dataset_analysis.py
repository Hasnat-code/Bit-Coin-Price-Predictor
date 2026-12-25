import csv
import math
import re
from io import StringIO

import numpy as np
import pandas as pd
from pandas.api.types import is_bool_dtype, is_numeric_dtype


MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_COLUMNS = 250
MAX_CELLS = 1_000_000
ISO_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


def read_dataset(content):
    if len(content) > MAX_FILE_BYTES:
        raise ValueError("CSV files must be 10 MB or smaller.")
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError("Upload a UTF-8 encoded CSV file.") from exc
    if any(ord(char) < 32 and char not in "\r\n\t" for char in text):
        raise ValueError("The file contains binary or unsupported characters.")

    try:
        reader = csv.reader(StringIO(text, newline=""), strict=True)
        header = next((row for row in reader if row), [])
        names = [name.strip() for name in header]
        if not names or any(not name for name in names):
            raise ValueError("A CSV header with a name for every column is required.")
        if len(names) != len(set(names)):
            raise ValueError("CSV column names must be unique.")
        if len(names) > MAX_COLUMNS:
            raise ValueError(f"Use a CSV with at most {MAX_COLUMNS} columns.")

        normalized = StringIO(newline="")
        writer = csv.writer(normalized)
        writer.writerow(names)
        row_count = 0
        for row in reader:
            if not row:
                continue
            if len(row) != len(names):
                raise ValueError(f"CSV line {reader.line_num} has {len(row)} fields; expected {len(names)}.")
            writer.writerow(row)
            row_count += 1
            if row_count * len(names) > MAX_CELLS:
                raise ValueError("Use a CSV with at most one million data cells.")
        if not row_count:
            raise ValueError("The CSV must include at least one data row.")
        normalized.seek(0)
        return pd.read_csv(normalized, skip_blank_lines=False)
    except (csv.Error, pd.errors.ParserError, pd.errors.EmptyDataError) as exc:
        raise ValueError("The CSV could not be parsed. Check the delimiter and quoting.") from exc


def number_or_none(value):
    result = float(value)
    return result if math.isfinite(result) else None


def numeric_details(finite):
    if finite.empty:
        return {}, []
    minimum, maximum = float(finite.min()), float(finite.max())
    scale = max(abs(minimum), abs(maximum)) or 1.0
    normalized = finite / scale
    stats = {
        "min": minimum,
        "max": maximum,
        "mean": number_or_none(normalized.mean() * scale),
        "median": number_or_none(normalized.median() * scale),
        "std": number_or_none(normalized.std() * scale) if len(finite) > 1 else None,
        "q1": number_or_none(normalized.quantile(0.25) * scale),
        "q3": number_or_none(normalized.quantile(0.75) * scale),
    }
    if minimum == maximum:
        return stats, [{"lower": minimum, "upper": maximum, "count": int(len(finite))}]
    # Bin the scaled values in unit coordinates so adjacent floating-point
    # values and extremely wide original ranges both have valid bin edges.
    left, right = minimum / scale, maximum / scale
    positions = (normalized - left) / (right - left) if right > left else (finite == maximum)
    counts, unit_edges = np.histogram(positions, bins=10, range=(0, 1))
    edges = (1 - unit_edges) * left + unit_edges * right
    return stats, [
        {"lower": float(edges[i] * scale), "upper": float(edges[i + 1] * scale), "count": int(count)}
        for i, count in enumerate(counts)
    ]


def profile_column(series, row_count):
    non_null = series.dropna()
    missing = row_count - len(non_null)
    column = {
        "name": str(series.name),
        "dtype": str(series.dtype),
        "missing": missing,
        "missing_pct": 100 * missing / row_count,
        "distinct": int(non_null.nunique()),
        "non_finite": 0,
    }
    if is_numeric_dtype(series) and not is_bool_dtype(series) and not non_null.empty:
        finite = non_null[np.isfinite(non_null)]
        column["kind"] = "numeric"
        column["non_finite"] = len(non_null) - len(finite)
        column["stats"], column["distribution"] = numeric_details(finite)
    elif not non_null.empty and non_null.map(lambda value: bool(ISO_DATE.fullmatch(str(value)))).all():
        dates = pd.to_datetime(non_null, format="%Y-%m-%d", errors="coerce")
        if dates.notna().all():
            return {
                **column,
                "kind": "date",
                "dtype": "date",
                "earliest": dates.min().date().isoformat(),
                "latest": dates.max().date().isoformat(),
            }
    if "kind" not in column:
        counts = non_null.value_counts().head(10)
        column.update({
            "kind": "categorical" if len(non_null) else "empty",
            "categories": [{"label": str(label), "count": int(count)} for label, count in counts.items()],
            "other_count": int(len(non_null) - counts.sum()),
        })
    return column


def analyze_dataset(content, filename):
    frame = read_dataset(content)
    rows, width = frame.shape
    if not rows:
        raise ValueError("The CSV must include at least one data row.")
    columns = [profile_column(frame[name], rows) for name in frame.columns]
    duplicates = int(frame.duplicated().sum())
    missing = sum(column["missing"] for column in columns)
    non_finite = sum(column["non_finite"] for column in columns)
    incomplete = [column for column in columns if column["missing"]]
    observations = []
    if incomplete:
        highest = max(incomplete, key=lambda column: column["missing"])
        observations.append(
            f"{len(incomplete)} of {width} columns contain missing values. "
            f"{highest['name']} has the most ({highest['missing_pct']:.1f}%)."
        )
    if duplicates:
        observations.append(f"{duplicates:,} rows repeat an earlier record ({100 * duplicates / rows:.1f}% of rows).")
    if non_finite:
        observations.append(f"{non_finite:,} infinite values were excluded from numerical statistics.")
    constants = [column["name"] for column in columns if column["distinct"] == 1]
    if constants:
        names = ", ".join(constants[:5])
        suffix = f" and {len(constants) - 5} more" if len(constants) > 5 else ""
        observations.append(f"These columns contain a single distinct non-missing value: {names}{suffix}.")
    if not missing and not duplicates and not non_finite:
        observations.append("All cells are populated and no duplicate rows or infinite values were detected.")
    return {
        "filename": filename,
        "rows": rows,
        "column_count": width,
        "missing_cells": missing,
        "missing_pct": 100 * missing / (rows * width),
        "duplicate_rows": duplicates,
        "duplicate_pct": 100 * duplicates / rows,
        "columns": columns,
        "observations": observations,
    }
