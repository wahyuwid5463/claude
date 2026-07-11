import type { Candle } from "../types.js";
import { fetchBinanceKlines } from "./binance.js";

const METALS_LIVE_URL = "https://api.metals.live/v1/spot/gold";

/** [timestampSeconds, pricePerOunceUsd] */
type MetalsLiveEntry = [number, number];

/**
 * Fetches spot gold (XAU/USD) history from the free metals.live API.
 * That API only exposes recent spot ticks (no OHLC candles), so we
 * synthesize single-price "candles" from it.
 */
async function fetchFromMetalsLive(limit: number): Promise<Candle[]> {
  const response = await fetch(METALS_LIVE_URL);
  if (!response.ok) {
    throw new Error(`metals.live request failed: ${response.status} ${response.statusText}`);
  }

  const raw = (await response.json()) as MetalsLiveEntry[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("metals.live returned no data");
  }

  return raw.slice(-limit).map(([timestampSeconds, price]): Candle => ({
    openTime: timestampSeconds * 1000,
    open: price,
    high: price,
    low: price,
    close: price,
    volume: 0,
  }));
}

/**
 * Fallback: PAX Gold (PAXG) is an ERC-20 token backed 1:1 by a fine troy
 * ounce of physical gold, and trades on Binance as PAXGUSDT. Its price
 * closely tracks spot XAU/USD, so we use it as a proxy when the primary
 * free gold API is unavailable.
 */
async function fetchFromPaxgProxy(interval: string, limit: number): Promise<Candle[]> {
  return fetchBinanceKlines("PAXGUSDT", interval, limit);
}

export async function fetchGoldCandles(interval: string, limit = 200): Promise<Candle[]> {
  try {
    return await fetchFromMetalsLive(limit);
  } catch (err) {
    console.warn(
      `[gold] primary source (metals.live) failed, falling back to PAXG proxy: ${
        (err as Error).message
      }`,
    );
    return fetchFromPaxgProxy(interval, limit);
  }
}
