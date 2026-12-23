"""Daily rebalanced allocations. Each sleeve closes at the end of each day."""

import pandas as pd
import numpy as np
import sys


def combine(frames, weights):
    if (
        len(frames) != len(weights)
        or min(weights) < 0
        or not np.isclose(sum(weights), 1)
    ):
        raise ValueError("Weights must be nonnegative and sum to one")
    if any(not f.index.equals(frames[0].index) for f in frames):
        raise ValueError("Trading dates must match")
    r = pd.concat([f.net for f in frames], axis=1)
    if not np.isfinite(r.values).all():
        raise ValueError("Missing returns")
    net = r.dot(np.array(weights))
    return pd.DataFrame(dict(net=net, equity=(1 + net).cumprod()))


if __name__ == "__main__":
    entries = [s.split("=", 1) for s in sys.argv[1:]]
    print(
        combine(
            [pd.read_csv(p, index_col=0) for w, p in entries],
            [float(w) for w, p in entries],
        ).to_csv(),
        end="",
    )
