import { fetchBinanceKlines } from "./dataSources/binance.js";
import { fetchGoldCandles } from "./dataSources/gold.js";
import { generateSignal } from "./strategy.js";
import { notifyConsole } from "./notify/console.js";
import { notifyTelegram } from "./notify/telegram.js";
import { isTelegramConfigured, isTradingActive, tradingParams } from "./config.js";
import { checkStopLossTakeProfit, handleSignal } from "./trader.js";
import type { AssetConfig, Candle, Signal, StrategyParams } from "./types.js";

async function fetchCandles(asset: AssetConfig, interval: string): Promise<Candle[]> {
  if (asset.assetClass === "metal") {
    return fetchGoldCandles(interval);
  }
  return fetchBinanceKlines(asset.symbol, interval);
}

async function notify(message: string): Promise<void> {
  await notifyConsole(message);
  if (isTelegramConfigured()) {
    try {
      await notifyTelegram(message);
    } catch (err) {
      console.error("Telegram notification failed:", (err as Error).message);
    }
  }
}

export async function checkAsset(
  asset: AssetConfig,
  interval: string,
  params: StrategyParams,
): Promise<Signal | null> {
  const candles = await fetchCandles(asset, interval);
  const signal = generateSignal(candles, params);
  const tradingActive = isTradingActive();

  console.log(
    `[${asset.label}] ${signal.action} @ ${signal.price.toFixed(2)} (RSI ${signal.rsi.toFixed(1)})`,
  );

  // Check stop-loss/take-profit on every poll, independent of the strategy
  // signal, since price can breach a level between signal changes.
  const slTpMessage = await checkStopLossTakeProfit(asset, signal.price, tradingActive);
  if (slTpMessage) {
    await notify(slTpMessage);
  }

  if (signal.action !== "HOLD") {
    const message = await handleSignal(asset, signal, tradingParams, tradingActive);
    if (message) {
      await notify(message);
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
