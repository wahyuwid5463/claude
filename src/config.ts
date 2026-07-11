import "dotenv/config";
import type { AssetConfig, StrategyParams, TradingParams } from "./types.js";

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value.trim().toLowerCase() === "true";
}

function parseIntEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseFloatEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : fallback;
}

const cryptoSymbols = (process.env.CRYPTO_SYMBOLS ?? "BTCUSDT,ETHUSDT")
  .split(",")
  .map((s) => s.trim().toUpperCase())
  .filter(Boolean);

const watchXau = parseBool(process.env.WATCH_XAU, true);

export const assets: AssetConfig[] = [
  ...cryptoSymbols.map((symbol) => ({
    label: `${symbol.replace(/USDT$/, "")}/USDT`,
    assetClass: "crypto" as const,
    symbol,
    executionSymbol: symbol,
  })),
  ...(watchXau
    ? [
        {
          label: "XAU/USD",
          assetClass: "metal" as const,
          symbol: "XAUUSD",
          // Gold has no direct Binance spot pair; orders execute against
          // PAXGUSDT (PAX Gold, backed 1:1 by physical gold) instead.
          executionSymbol: "PAXGUSDT",
        },
      ]
    : []),
];

export const klineInterval = process.env.KLINE_INTERVAL ?? "15m";
export const pollIntervalMs = parseIntEnv(process.env.POLL_INTERVAL_MS, 60_000);

export const strategyParams: StrategyParams = {
  emaFastPeriod: parseIntEnv(process.env.EMA_FAST_PERIOD, 12),
  emaSlowPeriod: parseIntEnv(process.env.EMA_SLOW_PERIOD, 26),
  rsiPeriod: parseIntEnv(process.env.RSI_PERIOD, 14),
  rsiOverbought: parseIntEnv(process.env.RSI_OVERBOUGHT, 70),
  rsiOversold: parseIntEnv(process.env.RSI_OVERSOLD, 30),
};

export const telegram = {
  botToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  chatId: process.env.TELEGRAM_CHAT_ID ?? "",
};

export function isTelegramConfigured(): boolean {
  return telegram.botToken.length > 0 && telegram.chatId.length > 0;
}

export const binance = {
  apiKey: process.env.BINANCE_API_KEY ?? "",
  apiSecret: process.env.BINANCE_API_SECRET ?? "",
  baseUrl: process.env.BINANCE_BASE_URL ?? "https://api.binance.com",
};

export function isBinanceTradingConfigured(): boolean {
  return binance.apiKey.length > 0 && binance.apiSecret.length > 0;
}

export const tradingParams: TradingParams = {
  // Defaults to false so the bot never places real orders unless you
  // explicitly opt in via .env. Requires BINANCE_API_KEY/SECRET too.
  enabled: parseBool(process.env.TRADING_ENABLED, false),
  orderSizeUsdt: parseFloatEnv(process.env.ORDER_SIZE_USDT, 10),
  stopLossPct: parseFloatEnv(process.env.STOP_LOSS_PCT, 0.05),
  takeProfitPct: parseFloatEnv(process.env.TAKE_PROFIT_PCT, 0.1),
};

export function isTradingActive(): boolean {
  return tradingParams.enabled && isBinanceTradingConfigured();
}
