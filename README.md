# XAU / Crypto Signal Bot

A live trading **signal** bot (not an execution/order bot) that watches XAU
(gold) and crypto pairs, computes an EMA-crossover + RSI strategy on each
new candle, and alerts you when a BUY or SELL signal fires.

## How it works

- **Crypto data**: [Binance public REST API](https://binance-docs.github.io/apidocs/spot/en/#kline-candlestick-data) (`/api/v3/klines`), no API key required.
- **Gold (XAU/USD) data**: [metals.live](https://metals.live) free spot API. If that's unavailable, it falls back to **PAXG/USDT** on Binance — PAX Gold is an ERC-20 token backed 1:1 by a troy ounce of physical gold and closely tracks spot XAU/USD, so it's used as a proxy.
- **Strategy**: EMA(fast) / EMA(slow) crossover, filtered by RSI so it won't buy into overbought conditions or sell into oversold conditions. See `src/strategy.ts`.
- **Alerts**: every actionable (non-HOLD) signal is logged to the console and appended to `signals.log`. If Telegram credentials are set, it also sends a Telegram message. The bot only notifies again when the action *changes* (e.g. BUY → SELL), so it won't spam repeated identical signals.

This is a **signal generator only** — it does not place trades or hold API
keys with trading permissions. Treat its output as a starting point for your
own research, not financial advice.

## Setup

```bash
npm install
cp .env.example .env
# edit .env — at minimum set TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID if you want alerts
npm start
```

To create a Telegram bot: message [@BotFather](https://t.me/BotFather) on
Telegram, run `/newbot`, and it will give you a token for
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

This tool generates informational trading signals based on a simple
technical strategy. It is not financial advice, and past performance of the
strategy is not indicative of future results. Use at your own risk.
