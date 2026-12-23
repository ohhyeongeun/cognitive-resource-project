# Next-session forecasts on Samsung Electronics
### A rolling pilot study of Kronos and statistical baselines

**Question.** Does the forecast with the lowest close error also yield the highest return under a fixed intraday rule? We compare one instrument and one evaluation period. This is an exploratory technical report without peer review.

**Data.** Yahoo Finance via yfinance, 005930.KS, auto-adjusted daily OHLC and volume. From a five-year pull we retained the last 300 observations through 2026-12-16. An earlier inconsistent bar (2024-10-14, close below low) lies outside that window. No raw quotes are redistributed. The 60 targets span 2026-09-18 through 2026-12-16. Dates come from observed rows. Adjustments and later vendor revisions can change results.

**Design.** At each origin we supply the previous 120 rows and the next session date. Walk repeats the last close. Drift adds the average price change. ARIMA(1,1,0) is refit at every origin. XGBoost and a 12-unit LSTM regress the next log return on ten lagged log returns. Each Kronos variant uses five individually drawn paths (temperature 1, top-p 0.9), with their mean as the point forecast. CPU seed 17 for each variant. The simulator takes a long position when the forecast exceeds the previous close and volume on the target session is nonzero, using zero volume as a no-fill proxy. Entry is at the next open and exit at that close. Each fill multiplies wealth by 0.999. Idle cash earns zero. No borrowing or shorting.

## Results

Errors are in adjusted KRW. Hit counts exact matches of the three signs including zero. Sharpe uses sample daily volatility, zero risk-free rate and 252 sessions per year. Drawdown includes starting wealth. A flat forecast is an error benchmark with no active exposure.

| Model | MAE | RMSE | Hit | Trades | Gross | Net | MDD | Sharpe |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| walk | 7151.2 | 8938.6 | 3.3% | 0 | 0.00% | 0.00% | 0.00% | — |
| drift | 7242.2 | 8930.4 | 41.7% | 22 | -14.86% | -18.52% | -21.90% | -2.72 |
| arima | 7158.4 | 8975.1 | 51.7% | 27 | -6.35% | -11.27% | -17.30% | -1.21 |
| xgb | 8665.7 | 10797.9 | 55.0% | 34 | -11.15% | -16.99% | -26.30% | -2.00 |
| lstm | 7089.5 | 9045.8 | 56.7% | 26 | 13.80% | 8.03% | -14.63% | 1.11 |
| mini | 9052.9 | 11552.6 | 53.3% | 26 | 1.02% | -4.11% | -13.47% | -0.42 |
| small | 7869.7 | 9992.6 | 56.7% | 21 | 10.74% | 6.18% | -10.01% | 1.06 |
| base | 7521.6 | 9143.4 | 60.0% | 34 | 17.85% | 10.10% | -12.34% | 1.33 |

## Interpretation and limits

Kronos-mini traded 26 times. A small gross gain turned negative after 52 fills. Kronos-small and LSTM had identical sign accuracy but took different trades. The forecast target includes overnight changes while the trading rule earns only intraday returns. Therefore sign accuracy alone cannot explain profit.

The 20-observation trend split used in the output compares the latest completed close with the first of those 20 closes. Only 12 targets fell into the rising group and 48 into the other group. No statistical significance or regime robustness is inferred. A single surviving equity cannot measure survivorship bias. Pretraining overlap has not been independently audited. Execution assumes fills without volume constraints, separate taxes, auction frictions or market impact. Five paths do not calibrate tail risks. Test additional seeds and a preregistered point-in-time universe before drawing general conclusions.

## Replication

Follow the model setup in README.md. Run the following with one CPU thread and compare the input hash against kr300.csv in checksums.txt. The original window starts 2025-09-23. The first 120-bar context begins 2026-03-26. A separate dated download reproduced the dates and volumes but differed by less than KRW 0.034 per adjusted price. Even small changes can alter discrete tokens. Exact replay requires the same snapshot, software and hardware. See versions.txt and checksums.txt for the tested dependencies and upstream model fingerprints.

```bash
python replicate.py
python research.py --source results/pilot.csv --models walk drift arima xgb lstm mini small base --days 60 --samples 5 --bps 10
```

Sources: [Kronos implementation](https://github.com/shiyu-coder/Kronos), [NeoQuasar weights](https://huggingface.co/NeoQuasar), [Yahoo Finance historical series](https://finance.yahoo.com/quote/005930.KS/history/).
