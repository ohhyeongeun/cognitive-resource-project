"""Run locally after the Korean market data vendor finalizes a session."""

import argparse
from pathlib import Path
import subprocess
import sys
import pandas as pd
import yfinance as yf
from research import check


def main():
    p = argparse.ArgumentParser()
    p.add_argument("ticker", nargs="?", default="005930.KS")
    p.add_argument("--models", nargs="+", default=["walk", "drift", "mini"])
    args = p.parse_args()
    now = pd.Timestamp.now(tz="Asia/Seoul")
    if not args.ticker.upper().endswith((".KS", ".KQ")) or now.hour < 18:
        p.error("Use a Korean equity after 18:00 KST")
    d = check(yf.Ticker(args.ticker).history(period="2y", auto_adjust=True))
    if d.index[-1].date() != now.date():
        print("No current session available")
        return
    path = Path("results") / now.strftime("daily-%Y%m%d-%H%M%S-%f.csv")
    path.parent.mkdir(exist_ok=True)
    d.to_csv(path)
    subprocess.run(
        [
            sys.executable,
            str(Path(__file__).with_name("research.py")),
            "--source",
            str(path),
            "--models",
            *args.models,
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
