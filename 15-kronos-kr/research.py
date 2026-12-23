"""Daily, rolling one-session forecast experiments."""

import argparse
import os
from pathlib import Path
import numpy as np
import pandas as pd

FIELDS = ["open", "high", "low", "close", "volume"]


def check(df):
    d = df.copy()
    d.columns = [str(column).strip().lower() for column in d.columns]
    if d.columns.has_duplicates:
        raise ValueError("중복된 열 이름이 있습니다.")
    missing = [field for field in FIELDS if field not in d.columns]
    if missing:
        raise ValueError(f"필수 열 누락: {', '.join(missing)}")
    d.index = pd.to_datetime(d.index, errors="raise")
    if d.index.tz is not None:
        d.index = d.index.tz_localize(None)
    if (
        d.index.hasnans
        or d.index.normalize().has_duplicates
        or not d.index.is_monotonic_increasing
    ):
        raise ValueError("거래일 순서와 중복을 확인하세요.")
    d = d[FIELDS + (["amount"] if "amount" in d else [])].astype(float)
    if (
        d.empty
        or not np.isfinite(d.values).all()
        or (d.iloc[:, :4] <= 0).any().any()
        or (d.iloc[:, 4:] < 0).any().any()
        or (d.high < d[["open", "close"]].max(axis=1)).any()
        or (d.low > d[["open", "close"]].min(axis=1)).any()
    ):
        raise ValueError("가격 범위, 결측치 또는 거래량 오류")
    return d


def load(source):
    if source == "demo":
        rng = np.random.default_rng(17)
        op = 100 * np.exp(rng.normal(0, 0.012, 260).cumsum())
        cl = op * np.exp(rng.normal(0, 0.01, len(op)))
        return check(
            pd.DataFrame(
                dict(
                    open=op,
                    close=cl,
                    high=np.maximum(op, cl) * 1.01,
                    low=np.minimum(op, cl) * 0.99,
                    volume=rng.integers(100, 500, len(op)),
                ),
                index=pd.bdate_range("2024-01-01", periods=len(op)),
            )
        )
    if not isinstance(source, str) or source.lower().endswith(".csv"):
        return check(pd.read_csv(source, index_col=0))
    import yfinance as yf

    raw = yf.Ticker(source).history(period="2y", auto_adjust=True)
    today = pd.Timestamp.now(tz=raw.index.tz).date()
    return check(raw[raw.index.date < today])


def kronos(size):
    import torch
    from model import Kronos, KronosTokenizer, KronosPredictor

    torch.manual_seed(17)
    tok = "2k" if size == "mini" else "base"
    predictor = KronosPredictor(
        Kronos.from_pretrained(
            os.getenv("KR_MODEL_ROOT", "NeoQuasar") + "/Kronos-" + size
        ),
        KronosTokenizer.from_pretrained(
            os.getenv("KR_MODEL_ROOT", "NeoQuasar") + "/Kronos-Tokenizer-" + tok
        ),
        max_context=2048 if size == "mini" else 512,
    )

    def forecast(hist, day, samples):
        return [
            predictor.predict(
                df=hist.copy(),
                x_timestamp=pd.Series(hist.index),
                y_timestamp=pd.Series([day]),
                pred_len=1,
                sample_count=1,
                T=1.0,
                top_p=0.9,
                verbose=False,
            )["close"].iloc[0]
            for _ in range(samples)
        ]

    return forecast


def estimate(name, h):
    p = h.close.to_numpy()
    if name == "walk":
        return p[-1]
    if name == "drift":
        return p[-1] + (p[-1] - p[0]) / (len(p) - 1)
    if name == "arima":
        from statsmodels.tsa.arima.model import ARIMA

        return ARIMA(p, order=(1, 1, 0)).fit().forecast()[0]
    r = np.diff(np.log(p)) * 100
    windows = np.lib.stride_tricks.sliding_window_view(r, 11)
    if name == "xgb":
        from xgboost import XGBRegressor

        model = XGBRegressor(n_estimators=40, max_depth=2, n_jobs=1, random_state=17)
        model.fit(windows[:, :10], windows[:, 10])
        delta = model.predict(r[None, -10:])[0]
    elif name == "lstm":
        import torch
        from torch import nn

        torch.manual_seed(17)
        net = nn.LSTM(1, 12, batch_first=True)
        out = nn.Linear(12, 1)
        opt = torch.optim.Adam(list(net.parameters()) + list(out.parameters()), lr=0.01)

        def apply(x):
            return out(net(x.unsqueeze(-1))[0][:, -1]).flatten()

        w = torch.tensor(windows, dtype=torch.float32)
        for _ in range(20):
            opt.zero_grad()
            ((apply(w[:, :10]) - w[:, 10]) ** 2).mean().backward()
            opt.step()
        delta = apply(torch.tensor(r[None, -10:], dtype=torch.float32)).item()
    else:
        raise ValueError(name)
    return p[-1] * np.exp(delta / 100)


def run(data, name="walk", window=120, days=30, bps=10, samples=5, adapter=None):
    d = check(data)
    if not (
        20 <= window <= 512
        and 1 <= days <= len(d) - window
        and 0 <= bps < 10000
        and samples >= 1
    ):
        raise ValueError("입력 기간 또는 비용을 확인하세요.")
    if name in ("mini", "small", "base") and adapter is None:
        adapter = kronos(name)
    rows = []
    for i in range(len(d) - days, len(d)):
        h = d.iloc[i - window : i].copy()
        day = d.index[i]
        paths = adapter(h, day, samples) if adapter else [estimate(name, h)]
        paths = np.asarray(paths, dtype=float)
        if paths.ndim != 1 or paths.size == 0 or not np.isfinite(paths).all() or (paths <= 0).any():
            raise ValueError("예측값은 양의 유한수로 이루어진 1차원 배열이어야 합니다.")
        pred = np.mean(paths)
        prev = h.close.iloc[-1]
        bar = d.iloc[i]
        active = pred > prev and bar.volume > 0
        gross = bar.close / bar.open if active else 1.0
        net = gross * (1 - bps / 10000) ** 2 if active else 1.0
        regime = "up" if prev > h.close.iloc[-20] else "down_or_flat"
        rows.append(
            [
                day,
                prev,
                pred,
                *np.quantile(paths, [0.1, 0.9]),
                bar.close,
                active,
                gross - 1,
                net - 1,
                regime,
            ]
        )
    a = pd.DataFrame(
        rows,
        columns="date prev prediction q10 q90 actual trade gross net regime".split(),
    ).set_index("date")
    a["equity"] = (1 + a.net).cumprod()
    return a


def metrics(a):
    e = a.prediction - a.actual
    curve = np.r_[1, (1 + a.net).cumprod()]
    sd = a.net.std()
    return dict(
        n=len(a),
        MAE=e.abs().mean(),
        RMSE=np.sqrt((e**2).mean()),
        hit=(np.sign(a.prediction - a.prev) == np.sign(a.actual - a.prev)).mean(),
        trades=int(a.trade.sum()),
        gross=(1 + a.gross).prod() - 1,
        net=curve[-1] - 1,
        MDD=(curve / np.maximum.accumulate(curve) - 1).min(),
        Sharpe=a.net.mean() / sd * np.sqrt(252) if sd > 0 else np.nan,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default="demo")
    parser.add_argument("--models", nargs="+", default=["walk", "drift"])
    parser.add_argument("--days", type=int, default=30)
    parser.add_argument("--bps", type=float, default=10)
    parser.add_argument("--samples", type=int, default=5)
    args = parser.parse_args()
    data = load(args.source)
    folder = Path("results") / pd.Timestamp.now().strftime("%Y%m%d-%H%M%S-%f")
    folder.mkdir(parents=True)
    data.to_csv(folder / "input.csv")
    (folder / "settings.txt").write_text(str(vars(args)), encoding="utf8")
    report = {}
    for model in args.models:
        a = run(data, model, days=args.days, bps=args.bps, samples=args.samples)
        a.to_csv(folder / (model + ".csv"))
        report[model] = metrics(a)
        for key, g in a.groupby("regime"):
            report[model + "_" + key] = metrics(g)
    summary = pd.DataFrame(report).T
    summary.to_csv(folder / "summary.csv")
    print(folder, summary.to_string(), sep="\n")
