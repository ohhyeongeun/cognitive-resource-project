"""Simulate next session closes for a user-specified trading date."""

import argparse
import numpy as np
import pandas as pd
from research import load, kronos

p = argparse.ArgumentParser()
p.add_argument("source")
p.add_argument("session", type=pd.Timestamp)
p.add_argument("--model", choices=["mini", "small", "base"], default="mini")
p.add_argument("--samples", type=int, default=20)
a = p.parse_args()
h = load(a.source).tail(120)
if len(h) < 120 or a.session <= h.index[-1] or a.samples < 1:
    p.error("Provide 120 completed bars, a later session and positive sample count")
paths = kronos(a.model)(h, a.session, a.samples)
if not np.isfinite(paths).all() or min(paths) <= 0:
    raise ValueError("Invalid forecast")
print(pd.Series(paths, name="simulated_close").to_csv(index=False))
print("q10, median, q90", np.quantile(paths, [0.1, 0.5, 0.9]))
