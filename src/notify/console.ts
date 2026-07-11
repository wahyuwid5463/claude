import { appendFile } from "node:fs/promises";
import type { AssetConfig, Signal } from "../types.js";

const LOG_FILE = "signals.log";

export function formatSignal(asset: AssetConfig, signal: Signal): string {
  const timestamp = new Date(signal.time).toISOString();
  return `[${timestamp}] ${asset.label} ${signal.action} @ ${signal.price.toFixed(2)} ` +
    `(EMA fast ${signal.emaFast.toFixed(2)} / slow ${signal.emaSlow.toFixed(2)}, RSI ${signal.rsi.toFixed(1)}) ` +
    `- ${signal.reason}`;
}

export async function notifyConsole(asset: AssetConfig, signal: Signal): Promise<void> {
  const line = formatSignal(asset, signal);
  console.log(line);
  try {
    await appendFile(LOG_FILE, `${line}\n`, "utf8");
  } catch (err) {
    console.error(`[console] failed to write to ${LOG_FILE}:`, (err as Error).message);
  }
}
