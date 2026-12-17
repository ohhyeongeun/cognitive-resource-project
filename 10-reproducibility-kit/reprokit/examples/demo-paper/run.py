"""데모 논문의 분석 스크립트: 단순 회귀와 부트스트랩 신뢰구간."""

import csv
import json
import os
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SEED = int(os.environ.get("REPROKIT_SEED", "42"))


def fit(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    slope = sxy / sxx
    return slope, my - slope * mx


def main():
    with open(ROOT / "data" / "input.csv", newline="") as fh:
        rows = list(csv.DictReader(fh))
    xs = [float(r["x"]) for r in rows]
    ys = [float(r["y"]) for r in rows]
    slope, intercept = fit(xs, ys)

    rng = random.Random(SEED)
    boots = []
    for _ in range(500):
        idx = [rng.randrange(len(xs)) for _ in xs]
        boots.append(fit([xs[i] for i in idx], [ys[i] for i in idx])[0])
    boots.sort()
    lo, hi = boots[12], boots[487]

    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    metrics = {"n": len(xs), "slope": round(slope, 8), "intercept": round(intercept, 8),
               "slope_ci95": [round(lo, 8), round(hi, 8)]}
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")
    with open(out / "table.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["quantity", "estimate"])
        w.writerow(["slope", f"{slope:.6f}"])
        w.writerow(["intercept", f"{intercept:.6f}"])
    print(f"slope={slope:.4f} intercept={intercept:.4f} CI=({lo:.4f}, {hi:.4f})")


if __name__ == "__main__":
    main()
