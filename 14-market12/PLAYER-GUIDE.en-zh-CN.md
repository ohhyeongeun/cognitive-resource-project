# Market 12 · Player Guide / 玩家指南

[한국어 안내](README.md) · [Web game source / 网页版源码](dist/index.html)

## English
Market 12 is an offline educational simulator. Start with ₩10,000,000 in virtual cash and make decisions over 12 simulated months. Prices, companies, and news are fictional; you cannot connect an account, trade real assets, or spend real money.

### Start and play
1. Open `dist/index.html` in a browser. Alternatively, from this folder run `python3 -m http.server 8000 -d dist` and open the local address. The interface itself is still Korean.
2. Pick a scenario under **미션 고르기**. Read the briefing under **장 시작 전**. The headlines are fictional and do not reveal the exact price moves.
3. Select an asset under **거래 종목**. Enter an integer amount in **주문 금액 (원)**. **매수** buys; **매도** sells. Orders start at ₩1,000 and each costs a 0.1% fee. The quick-size buttons use the selected buy or sell basis.
4. Select **다음 달** to settle the month, or **최종 정산** at month 12. Check **총 평가액** (portfolio value), **누적 수익률** (cumulative return), and **최대낙폭** (steepest percentage decline from a previous portfolio peak).
5. To test a different strategy under the same market sequence, use **같은 시장 재도전** at the end. Progress is stored locally in the browser where local storage is available.

| Scenario | Win condition |
|---|---|
| 전기차 전환기 · EV transition | Outperform the market ETF with maximum drawdown at or below 15%. |
| 비트코인 과열장 · Bitcoin boom | Finish at +12% or better with maximum drawdown at or below 20%. |
| 침체 속 방어 · Recession defense | Finish at or above starting capital with maximum drawdown at or below 8%. |

Assets: **한빛모터스** fictional automaker, **류진EV** fictional EV stock, **비트코인** simulated Bitcoin, **시장 ETF** simulated stock-market benchmark, and **국채 ETF** simulated government-bond fund. This guide is not financial advice. Android source is included; this is not a Play Store release.

## 简体中文
Market 12 是离线投资教学模拟器。初始资金为 1,000 万韩元虚拟现金，共进行 12 个模拟月。价格、公司和新闻都是虚构的；不能连接真实账户、交易真实资产或支出真实货币。

### 启动和玩法
1. 用浏览器打开 `dist/index.html`。也可以在本目录运行 `python3 -m http.server 8000 -d dist`，然后打开本地地址。游戏界面目前仍为韩文。
2. 在 **미션 고르기（选择任务）**中选择情境，阅读 **장 시작 전（开盘前）**的简报。虚构新闻不提供确切涨跌幅。
3. 在 **거래 종목（交易标的）**中选一种资产，在 **주문 금액 (원)（订单金额，韩元）**中输入整数。**매수**为买入，**매도**为卖出。每笔最低 1,000 韩元，手续费为 0.1%。快捷比例以当前选定的买入或卖出基数计算。
4. 点击 **다음 달（下一个月）**结算，或在第 12 个月点 **최종 정산（最终结算）**。查看 **총 평가액（组合市值）**、**누적 수익률（累计收益率）**和 **최대낙폭（最大回撤，即从先前高点开始的最大跌幅）**。
5. 结束后点 **같은 시장 재도전（重玩同一市场）**，用同一市场序列比较不同策略。浏览器支持本地存储时，进度保存在本机。

| 情境 | 获胜条件 |
|---|---|
| 전기차 전환기 · 电动车转型 | 跑赢市场 ETF，最大回撤不超过 15%。 |
| 비트코인 과열장 · 比特币热潮 | 最终收益率至少 12%，最大回撤不超过 20%。 |
| 침체 속 방어 · 衰退防守 | 保住初始本金，最大回撤不超过 8%。 |

标的包括虚构汽车公司 **한빛모터스**、虚构电动车公司 **류진EV**、模拟比特币 **비트코인**、模拟股市基准 **시장 ETF** 和模拟国债基金 **국채 ETF**。本指南不是投资建议。仓库提供 Android 源码，并非 Google Play 发布版。
