import { fetchBinanceKlines } from "./dataSources/binance.js";
import { fetchGoldCandles } from "./dataSources/gold.js";
import { generateSignal } from "./strategy.js";
import { notifyConsole } from "./notify/console.js";
import { notifyTelegram } from "./notify/telegram.js";
import { isTelegramConfigured } from "./config.js";
import type { AssetConfig, Candle, Signal, SignalAction, StrategyParams } from "./types.js";

async function fetchCandles(asset: AssetConfig, interval: string): Promise<Candle[]> {
  if (asset.assetClass === "metal") {
    return fetchGoldCandles(interval);
  }
  return fetchBinanceKlines(asset.symbol, interval);
}

/** Tracks the last actionable (non-HOLD) signal per asset so we only notify on changes. */
const lastActionByAsset = new Map<string, SignalAction>();

export async function checkAsset(
  asset: AssetConfig,
  interval: string,
  params: StrategyParams,
): Promise<Signal | null> {
  const candles = await fetchCandles(asset, interval);
  const signal = generateSignal(candles, params);

  console.log(
    `[${asset.label}] ${signal.action} @ ${signal.price.toFixed(2)} (RSI ${signal.rsi.toFixed(1)})`,
  );

  const lastAction = lastActionByAsset.get(asset.symbol);
  const isNewActionableSignal = signal.action !== "HOLD" && signal.action !== lastAction;

  if (isNewActionableSignal) {
    lastActionByAsset.set(asset.symbol, signal.action);
    await notifyConsole(asset, signal);
    if (isTelegramConfigured()) {
      try {
        await notifyTelegram(asset, signal);
      } catch (err) {
        console.error(`[${asset.label}] Telegram notification failed:`, (err as Error).message);
      }
    }
  }

  return signal;
}

export async function runPollingLoop(
  assets: AssetConfig[],
  interval: string,
  pollIntervalMs: number,
  params: StrategyParams,
  signal?: AbortSignal,
): Promise<void> {
  while (!signal?.aborted) {
    await Promise.all(
      assets.map(async (asset) => {
        try {
          await checkAsset(asset, interval, params);
        } catch (err) {
          console.error(`[${asset.label}] error checking signal:`, (err as Error).message);
        }
      }),
    );

    await sleep(pollIntervalMs, signal);
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}
