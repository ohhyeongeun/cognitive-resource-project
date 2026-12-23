"""Fetch a fresh vendor snapshot for the pilot study, without redistributing quotes."""

from pathlib import Path
import hashlib
import yfinance as yf
from research import check

if __name__ == "__main__":
    d = yf.Ticker("005930.KS").history(
        start="2025-01-01", end="2026-12-17", auto_adjust=True
    )
    d.index = d.index.tz_localize(None)
    d = d.tail(300)
    check(d)
    if (
        len(d) != 300
        or str(d.index[-60].date()) != "2026-09-18"
        or str(d.index[-1].date()) != "2026-12-16"
    ):
        raise ValueError("Session coverage changed")
    folder = Path("results")
    folder.mkdir(exist_ok=True)
    f = folder / "pilot.csv"
    d.to_csv(f)
    print(f, hashlib.sha256(f.read_bytes()).hexdigest())
