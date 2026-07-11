# XAU / Crypto Signal & Trading Bot

A Node.js/TypeScript bot that watches XAU (gold) and crypto pairs, computes
an EMA-crossover + RSI strategy on each new candle, and either **alerts
you** or **automatically trades** the signal — configurable via one
environment variable.

## How it works

- **Crypto data**: [Binance public REST API](https://binance-docs.github.io/apidocs/spot/en/#kline-candlestick-data) (`/api/v3/klines`), no API key required.
- **Gold (XAU/USD) data**: [metals.live](https://metals.live) free spot API. If that's unavailable, it falls back to **PAXG/USDT** on Binance — PAX Gold is an ERC-20 token backed 1:1 by a troy ounce of physical gold and closely tracks spot XAU/USD, so it's used as a proxy for both price data and, when trading live, order execution (Binance has no direct XAU/USD spot pair).
- **Strategy**: EMA(fast) / EMA(slow) crossover, filtered by RSI so it won't buy into overbought conditions or sell into oversold conditions. See `src/strategy.ts`.
- **Positions**: one open position per asset, sized at a fixed USDT amount (`ORDER_SIZE_USDT`) per BUY signal, with a stop-loss and take-profit computed from entry price. Positions are checked against SL/TP on every poll, independent of new signals. Open positions persist to `positions.json` so they survive a restart. See `src/trader.ts`.
- **Alerts**: every trade action (open, close, SL/TP hit) is logged to the console and appended to `signals.log`. If Telegram credentials are set, it also sends a Telegram message.

## Two modes: dry-run vs. live trading

**`TRADING_ENABLED=false` (default) — dry-run / signal-only mode.** The bot
tracks *virtual* positions and reports what it *would* have done (entry,
SL/TP, P&L) without ever calling the exchange or touching real funds. Safe
default — use this to sanity-check strategy behavior first.

**`TRADING_ENABLED=true` + `BINANCE_API_KEY`/`BINANCE_API_SECRET` set — live
trading.** The bot places real market orders on Binance with real money.

> [!WARNING]
> Live trading uses real funds and this strategy has not been proven
> profitable. Bugs, exchange downtime, slippage, or bad market conditions
> can all cause losses beyond the configured stop-loss. Before enabling
> `TRADING_ENABLED=true`:
> - Create your Binance API key with **Spot Trading permission only**.
>   **Never enable "Enable Withdrawals"** on this key — if the key ever
>   leaks, that's the difference between "attacker can trade your funds"
>   and "attacker can drain your account."
> - Consider testing against `BINANCE_BASE_URL=https://testnet.binance.vision`
>   (Binance's Spot Testnet, fake funds) before pointing at the real
>   `https://api.binance.com`.
> - Start with a small `ORDER_SIZE_USDT` and watch it run for a while
>   before increasing size.
> - This is not financial advice. Use at your own risk.

## Setup

```bash
npm install
cp .env.example .env
# edit .env — see Configuration below
npm start
```

To create a Telegram bot for alerts: message [@BotFather](https://t.me/BotFather)
on Telegram, run `/newbot`, and it will give you a token for
`TELEGRAM_BOT_TOKEN`. To get your `TELEGRAM_CHAT_ID`, message your new bot
once, then visit `https://api.telegram.org/bot<TOKEN>/getUpdates` and read
`message.chat.id` from the response.

## Configuration

All configuration is via environment variables (see `.env.example`):

| Variable | Default | Description |
| --- | --- | --- |
| `CRYPTO_SYMBOLS` | `BTCUSDT,ETHUSDT` | Comma-separated Binance symbols to watch |
| `WATCH_XAU` | `true` | Include gold (XAU/USD) in the watchlist |
| `KLINE_INTERVAL` | `15m` | Candle interval (Binance format: `1m`, `5m`, `15m`, `1h`, `4h`, `1d`) |
| `POLL_INTERVAL_MS` | `60000` | How often to poll for new candles |
| `EMA_FAST_PERIOD` / `EMA_SLOW_PERIOD` | `12` / `26` | EMA crossover periods |
| `RSI_PERIOD` | `14` | RSI lookback period |
| `RSI_OVERBOUGHT` / `RSI_OVERSOLD` | `70` / `30` | RSI filter thresholds |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | _(empty)_ | Optional Telegram alerts |
| `TRADING_ENABLED` | `false` | Master switch for placing real orders (see above) |
| `BINANCE_API_KEY` / `BINANCE_API_SECRET` | _(empty)_ | Binance credentials, Spot Trading permission only |
| `BINANCE_BASE_URL` | `https://api.binance.com` | Set to `https://testnet.binance.vision` for paper trading |
| `ORDER_SIZE_USDT` | `10` | Fixed USDT amount spent per BUY signal |
| `STOP_LOSS_PCT` / `TAKE_PROFIT_PCT` | `0.05` / `0.10` | Stop-loss / take-profit as a fraction of entry price |

## Development

```bash
npm run dev        # run with auto-restart on file changes
npm run typecheck   # TypeScript type checking
npm test            # unit tests (vitest)
npm run build        # compile to dist/
```

## Network access

This bot needs outbound HTTPS access to `api.binance.com` and
`api.metals.live` (and `api.telegram.org` if Telegram alerts are enabled).
It won't work in sandboxes that block those hosts.

## Disclaimer

This tool generates trading signals and, if configured, places real orders
based on a simple technical strategy. It is not financial advice, and past
performance of the strategy is not indicative of future results. Use at
your own risk.
