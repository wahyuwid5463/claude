import "dotenv/config";
import type { AssetConfig, StrategyParams } from "./types.js";

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value.trim().toLowerCase() === "true";
}

function parseIntEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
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
  })),
  ...(watchXau
    ? [
        {
          label: "XAU/USD",
          assetClass: "metal" as const,
          symbol: "XAUUSD",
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
