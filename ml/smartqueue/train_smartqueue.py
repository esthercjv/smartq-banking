"""
SmartQ Banking - retrain the wait-time model on the public Smart Queue dataset.

Usage (in the folder that holds smart_queue_dataset.csv):
    python train_smartqueue.py
    python train_smartqueue.py --csv path/to/smart_queue_dataset.csv --out ml_output_smartqueue

What it does
  1. Keeps only the bank_branch queue, Monday to Friday (closest to Malaysian branch hours).
  2. Builds the same 3 features your app uses:
       queue_length  = people still waiting ahead when the customer arrives
       arrival_hour  = hour of arrival (9..16)
       peak_hour     = 1 if arrival hour is 9-11 or 14-16 (the app's definition), else 0
  3. 80/20 train/test split (random_state=42).
  4. Compares: baseline (training average), linear regression, decision tree, random forest.
  5. Prints the linear regression formula to paste into src/ml/waitTimeModel.ts.
  6. Saves metrics + formula into the output folder.

NOTE: the dataset is SIMULATED (see generate_dataset.py by its author).
"""
import argparse
import json
import os

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.tree import DecisionTreeRegressor

PEAK_HOURS = (9, 10, 11, 14, 15, 16)
FEATURES = ["queue_length", "arrival_hour", "peak_hour"]


def load_and_prepare(csv_path):
    df = pd.read_csv(
        csv_path, parse_dates=["arrival_time", "service_start", "service_end"]
    )
    print(f"Loaded {len(df):,} rows, queues: {df.queue_id.value_counts().to_dict()}")

    d = df[df.queue_id == "bank_branch"].copy()
    d["dow"] = d.arrival_time.dt.dayofweek
    d = d[d.dow < 5].copy()  # Monday-Friday only
    d["wait"] = (d.service_start - d.arrival_time).dt.total_seconds() / 60.0
    d["date"] = d.arrival_time.dt.date
    d = d.sort_values("arrival_time").reset_index(drop=True)

    # queue_length = earlier customers (same day) who have not started service yet
    ql = np.zeros(len(d), dtype=int)
    for _, g in d.groupby("date", sort=False):
        idx = g.index.values
        arr = g.arrival_time.values.astype("datetime64[s]").astype("int64")
        start = g.service_start.values.astype("datetime64[s]").astype("int64")
        n = len(g)
        earlier = np.arange(n)[None, :] < np.arange(n)[:, None]
        waiting = start[None, :] > arr[:, None]
        ql[idx] = (earlier & waiting).sum(axis=1)
    d["queue_length"] = ql
    d["arrival_hour"] = d.arrival_time.dt.hour
    d["peak_hour"] = d.arrival_hour.isin(PEAK_HOURS).astype(int)
    return d


def metrics(y_true, y_pred):
    return {
        "MAE": float(mean_absolute_error(y_true, y_pred)),
        "RMSE": float(mean_squared_error(y_true, y_pred) ** 0.5),
        "R2": float(r2_score(y_true, y_pred)),
    }


def main(csv_path, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    d = load_and_prepare(csv_path)

    print(f"\nRows used (bank_branch, Mon-Fri): {len(d):,}")
    print("Wait (min):", d.wait.describe().round(2).to_dict())
    print("Share waiting 0 min:", round(float((d.wait <= 0.0001).mean()), 3))
    print("Correlation with wait:",
          d[FEATURES + ["wait"]].corr()["wait"].round(3).to_dict())

    X, y = d[FEATURES].values, d.wait.values
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
    print(f"\nTrain {len(y_tr):,} | Test {len(y_te):,} | training average = {y_tr.mean():.3f} min")

    results = {}
    results["Baseline (training average)"] = metrics(y_te, np.full_like(y_te, y_tr.mean()))

    lr = LinearRegression().fit(X_tr, y_tr)
    results["Linear regression"] = metrics(y_te, lr.predict(X_te))
    dt = DecisionTreeRegressor(max_depth=6, random_state=42).fit(X_tr, y_tr)
    results["Decision tree"] = metrics(y_te, dt.predict(X_te))
    rf = RandomForestRegressor(
        n_estimators=100, min_samples_leaf=20, random_state=42, n_jobs=-1
    ).fit(X_tr, y_tr)
    results["Random forest"] = metrics(y_te, rf.predict(X_te))

    print("\n{:<30}{:>8}{:>8}{:>8}".format("Model", "MAE", "RMSE", "R2"))
    for name, m in results.items():
        print("{:<30}{:>8.3f}{:>8.3f}{:>8.3f}".format(name, m["MAE"], m["RMSE"], m["R2"]))

    # 5-fold cross-validation for the linear model (checks the result is stable)
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    cv = -cross_val_score(LinearRegression(), X, y, cv=kf, scoring="neg_mean_absolute_error")
    print(f"\n5-fold CV MAE (linear regression): {cv.mean():.3f} +/- {cv.std():.3f}")

    b0, (b_q, b_h, b_p) = float(lr.intercept_), lr.coef_.tolist()
    formula = (
        f"Wait = {b0:.4f} + {b_q:.4f} x queue_length + {b_h:.4f} x arrival_hour "
        f"+ {b_p:.4f} x peak_hour"
    )
    print("\nFORMULA FOR THE APP (clamp the result at 0 minutes):")
    print("  ", formula)
    print(f"   intercept={b0:.4f}  queue_length={b_q:.4f}  arrival_hour={b_h:.4f}  peak_hour={b_p:.4f}")

    pd.DataFrame(results).T.round(4).to_csv(os.path.join(out_dir, "model_comparison.csv"))
    with open(os.path.join(out_dir, "formula.json"), "w") as f:
        json.dump(
            {
                "intercept": b0,
                "queue_length": b_q,
                "arrival_hour": b_h,
                "peak_hour": b_p,
                "peak_hours": list(PEAK_HOURS),
                "rows_used": int(len(d)),
                "train_rows": int(len(y_tr)),
                "test_rows": int(len(y_te)),
                "training_average_wait": float(y_tr.mean()),
                "cv_mae_mean": float(cv.mean()),
                "note": "Trained on a public SIMULATED dataset (Smart Queue Wait-Time, bank_branch, Mon-Fri).",
            },
            f,
            indent=2,
        )
    print(f"\nSaved model_comparison.csv and formula.json in '{out_dir}'")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default="smart_queue_dataset.csv")
    ap.add_argument("--out", default="ml_output_smartqueue")
    a = ap.parse_args()
    main(a.csv, a.out)