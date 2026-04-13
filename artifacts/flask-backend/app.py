import os
import json
import io
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
import anthropic

app = Flask(__name__)
CORS(app)

def compute_outliers_iqr(series: pd.Series):
    q1 = series.quantile(0.25)
    q3 = series.quantile(0.75)
    iqr = q3 - q1
    lower = q1 - 1.5 * iqr
    upper = q3 + 1.5 * iqr
    return lower, upper

def get_column_type(series: pd.Series) -> str:
    if pd.api.types.is_numeric_dtype(series):
        # check if looks like time series (if column name has date/time keywords)
        return "numeric"
    if pd.api.types.is_datetime64_any_dtype(series):
        return "datetime"
    # try parsing as datetime
    if series.dtype == object:
        try:
            pd.to_datetime(series.dropna().head(10))
            return "datetime"
        except Exception:
            pass
    nunique = series.nunique()
    total = len(series.dropna())
    if nunique <= 20 or (total > 0 and nunique / total < 0.3):
        return "categorical"
    return "text"

@app.route("/flask-api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/flask-api/analyze", methods=["POST"])
def analyze():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename or not file.filename.endswith(".csv"):
        return jsonify({"error": "Please upload a CSV file"}), 400

    try:
        content = file.read()
        df = pd.read_csv(io.BytesIO(content))
    except Exception as e:
        return jsonify({"error": f"Failed to parse CSV: {str(e)}"}), 400

    n_rows, n_cols = df.shape
    columns = []
    numeric_cols = []

    for col in df.columns:
        series = df[col]
        col_type = get_column_type(series)
        missing_count = series.isna().sum()
        missing_pct = round(missing_count / len(series) * 100, 2) if len(series) > 0 else 0

        col_info = {
            "name": col,
            "type": col_type,
            "missing_pct": missing_pct,
            "missing_count": int(missing_count),
            "unique_count": int(series.nunique()),
        }

        if col_type == "numeric":
            numeric_cols.append(col)
            clean = series.dropna()
            col_info["stats"] = {
                "mean": round(float(clean.mean()), 4) if len(clean) else None,
                "median": round(float(clean.median()), 4) if len(clean) else None,
                "std": round(float(clean.std()), 4) if len(clean) else None,
                "min": round(float(clean.min()), 4) if len(clean) else None,
                "max": round(float(clean.max()), 4) if len(clean) else None,
                "q25": round(float(clean.quantile(0.25)), 4) if len(clean) else None,
                "q75": round(float(clean.quantile(0.75)), 4) if len(clean) else None,
            }
            lower, upper = compute_outliers_iqr(clean)
            outlier_count = int(((clean < lower) | (clean > upper)).sum())
            col_info["outlier_count"] = outlier_count
        elif col_type == "categorical":
            vc = series.value_counts().head(5)
            col_info["top_values"] = [{"value": str(k), "count": int(v)} for k, v in vc.items()]

        columns.append(col_info)

    # Correlations
    correlations = []
    if len(numeric_cols) >= 2:
        numeric_df = df[numeric_cols].dropna()
        corr_matrix = numeric_df.corr()
        seen = set()
        for i, c1 in enumerate(numeric_cols):
            for j, c2 in enumerate(numeric_cols):
                if i >= j:
                    continue
                key = tuple(sorted([c1, c2]))
                if key in seen:
                    continue
                seen.add(key)
                val = corr_matrix.loc[c1, c2]
                if not np.isnan(val):
                    correlations.append({
                        "col1": c1,
                        "col2": c2,
                        "correlation": round(float(val), 4)
                    })
        correlations.sort(key=lambda x: abs(x["correlation"]), reverse=True)
        correlations = correlations[:10]

    # Detect time-series columns by name
    time_keywords = ["date", "time", "year", "month", "day", "timestamp", "week", "period"]
    time_cols = [
        col for col in df.columns
        if get_column_type(df[col]) == "datetime" or
        any(kw in col.lower() for kw in time_keywords)
    ]

    # Build chart data for each column
    chart_data = build_chart_data(df, columns, time_cols)

    # Summary for AI insights
    summary = {
        "rows": n_rows,
        "columns": n_cols,
        "numeric_columns": [c for c in columns if c["type"] == "numeric"],
        "categorical_columns": [c for c in columns if c["type"] == "categorical"],
        "top_correlations": correlations[:5],
        "time_columns": time_cols,
    }

    return jsonify({
        "rows": n_rows,
        "columns": columns,
        "correlations": correlations,
        "chart_data": chart_data,
        "time_cols": time_cols,
        "summary_for_ai": summary,
    })


def build_chart_data(df: pd.DataFrame, columns: list, time_cols: list) -> dict:
    chart_data = {}

    for col_info in columns:
        col = col_info["name"]
        col_type = col_info["type"]

        if col_type == "categorical":
            vc = df[col].value_counts().head(10)
            chart_data[col] = {
                "type": "bar",
                "data": [{"name": str(k), "value": int(v)} for k, v in vc.items()]
            }

        elif col_type == "numeric":
            series = df[col].dropna()
            # Get outlier bounds
            lower, upper = compute_outliers_iqr(series)

            # If there's a time column, do line chart
            time_col = time_cols[0] if time_cols else None
            if time_col and time_col != col:
                try:
                    time_series = pd.to_datetime(df[time_col])
                    temp_df = pd.DataFrame({"time": time_series, "value": df[col]}).dropna()
                    temp_df = temp_df.sort_values("time")
                    # sample down if too large
                    if len(temp_df) > 200:
                        temp_df = temp_df.iloc[::len(temp_df)//200]
                    data = []
                    for _, row in temp_df.iterrows():
                        val = float(row["value"])
                        is_outlier = bool(val < float(lower) or val > float(upper))
                        data.append({
                            "name": str(row["time"].date() if hasattr(row["time"], "date") else row["time"]),
                            "value": round(val, 4),
                            "outlier": is_outlier,
                        })
                    chart_data[col] = {"type": "line", "data": data}
                    continue
                except Exception:
                    pass

            # Scatter with index as x, or histogram-like bar
            sample_size = min(500, len(series))
            sampled = series.sample(n=sample_size, random_state=42) if len(series) > sample_size else series
            data = []
            for idx_val, val in sampled.items():
                fval = float(val)
                is_outlier = bool(fval < float(lower) or fval > float(upper))
                data.append({
                    "name": str(idx_val),
                    "value": round(fval, 4),
                    "outlier": is_outlier,
                })
            chart_data[col] = {"type": "scatter", "data": data}

        elif col_type == "datetime":
            try:
                parsed = pd.to_datetime(df[col])
                monthly = parsed.dt.to_period("M").value_counts().sort_index().head(24)
                chart_data[col] = {
                    "type": "bar",
                    "data": [{"name": str(k), "value": int(v)} for k, v in monthly.items()]
                }
            except Exception:
                pass

    return chart_data


@app.route("/flask-api/insights", methods=["POST"])
def insights():
    data = request.get_json()
    if not data or "summary" not in data:
        return jsonify({"error": "Missing summary data"}), 400

    summary = data["summary"]

    base_url = os.environ.get("AI_INTEGRATIONS_ANTHROPIC_BASE_URL")
    api_key = os.environ.get("AI_INTEGRATIONS_ANTHROPIC_API_KEY")

    if not base_url or not api_key:
        return jsonify({"error": "AI integration not configured"}), 500

    client = anthropic.Anthropic(
        api_key=api_key,
        base_url=base_url,
    )

    prompt = f"""You are a data analyst. Analyze this dataset summary and provide insights.

Dataset Summary:
- Rows: {summary.get("rows")}
- Total columns: {summary.get("columns")}
- Numeric columns: {json.dumps([c["name"] for c in summary.get("numeric_columns", [])], indent=None)}
- Categorical columns: {json.dumps([c["name"] for c in summary.get("categorical_columns", [])], indent=None)}
- Time columns: {json.dumps(summary.get("time_columns", []))}
- Top correlations: {json.dumps(summary.get("top_correlations", []))}

Numeric column statistics:
{json.dumps([{"name": c["name"], "stats": c.get("stats", {}), "outliers": c.get("outlier_count", 0)} for c in summary.get("numeric_columns", [])], indent=2)}

Return ONLY a valid JSON object (no markdown, no code fences) with exactly this structure:
{{
  "insights": [
    {{"title": "...", "description": "...", "severity": "info|warning|critical"}},
    {{"title": "...", "description": "...", "severity": "info|warning|critical"}},
    {{"title": "...", "description": "...", "severity": "info|warning|critical"}}
  ],
  "recommendations": [
    {{"title": "...", "description": "...", "action": "..."}},
    {{"title": "...", "description": "...", "action": "..."}}
  ]
}}

Rules:
- Provide exactly 3 key insights and exactly 2 actionable recommendations
- Base insights on actual data patterns, missing values, outliers, and correlations
- Severity: "critical" for major data quality issues, "warning" for moderate concerns, "info" for observations
- Keep each description under 100 words
- Make recommendations specific and actionable"""

    try:
        message = client.messages.create(
            model="claude-haiku-4-5",
            max_tokens=8192,
            messages=[{"role": "user", "content": prompt}],
        )
        raw = message.content[0].text.strip()
        # Strip any accidental markdown code fences
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        result = json.loads(raw)
        return jsonify(result)
    except json.JSONDecodeError as e:
        return jsonify({"error": f"AI returned invalid JSON: {str(e)}"}), 500
    except Exception as e:
        return jsonify({"error": f"AI call failed: {str(e)}"}), 500


if __name__ == "__main__":
    port = int(os.environ.get("FLASK_PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
