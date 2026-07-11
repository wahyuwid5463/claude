import type { Candle } from "../types.js";

const BINANCE_KLINES_URL = "https://api.binance.com/api/v3/klines";

type RawKline = [
  number, // open time
  string, // open
  string, // high
  string, // low
  string, // close
  string, // volume
  number, // close time
  string, // quote asset volume
  number, // number of trades
  string, // taker buy base asset volume
  string, // taker buy quote asset volume
  string, // unused
];

export async function fetchBinanceKlines(
  symbol: string,
  interval: string,
  limit = 200,
): Promise<Candle[]> {
  const url = new URL(BINANCE_KLINES_URL);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", interval);
  url.searchParams.set("limit", String(limit));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Binance klines request failed for ${symbol}: ${response.status} ${response.statusText}`,
    );
  }

  const raw = (await response.json()) as RawKline[];
  return raw.map(
    ([openTime, open, high, low, close, volume]): Candle => ({
      openTime,
      open: Number(open),
      high: Number(high),
      low: Number(low),
      close: Number(close),
      volume: Number(volume),
    }),
  );
}
