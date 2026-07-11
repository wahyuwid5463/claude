import { ema, rsi } from "./indicators.js";
import type { Candle, Signal, StrategyParams } from "./types.js";

/**
 * EMA-crossover strategy with an RSI filter:
 *  - BUY when the fast EMA crosses above the slow EMA, unless RSI already
 *    signals overbought conditions.
 *  - SELL when the fast EMA crosses below the slow EMA, unless RSI already
 *    signals oversold conditions.
 *  - Otherwise HOLD.
 */
export function generateSignal(candles: Candle[], params: StrategyParams): Signal {
  const minCandles = Math.max(params.emaSlowPeriod, params.rsiPeriod) + 1;
  if (candles.length < minCandles) {
    throw new Error(
      `Not enough candles to generate a signal: need at least ${minCandles}, got ${candles.length}`,
    );
  }

  const closes = candles.map((c) => c.close);
  const emaFastSeries = ema(closes, params.emaFastPeriod);
  const emaSlowSeries = ema(closes, params.emaSlowPeriod);
  const rsiSeries = rsi(closes, params.rsiPeriod);

  const lastIndex = closes.length - 1;
  const prevIndex = lastIndex - 1;

  const emaFast = emaFastSeries[lastIndex];
  const emaSlow = emaSlowSeries[lastIndex];
  const prevEmaFast = emaFastSeries[prevIndex];
  const prevEmaSlow = emaSlowSeries[prevIndex];
  const currentRsi = rsiSeries[lastIndex];
  const price = closes[lastIndex];
  const time = candles[lastIndex].openTime;

  const crossedUp = prevEmaFast <= prevEmaSlow && emaFast > emaSlow;
  const crossedDown = prevEmaFast >= prevEmaSlow && emaFast < emaSlow;

  if (crossedUp && currentRsi < params.rsiOverbought) {
    return {
      action: "BUY",
      reason: `EMA(${params.emaFastPeriod}) crossed above EMA(${params.emaSlowPeriod}); RSI ${currentRsi.toFixed(1)} not overbought`,
      price,
      emaFast,
      emaSlow,
      rsi: currentRsi,
      time,
    };
  }

  if (crossedDown && currentRsi > params.rsiOversold) {
    return {
      action: "SELL",
      reason: `EMA(${params.emaFastPeriod}) crossed below EMA(${params.emaSlowPeriod}); RSI ${currentRsi.toFixed(1)} not oversold`,
      price,
      emaFast,
      emaSlow,
      rsi: currentRsi,
      time,
    };
  }

  return {
    action: "HOLD",
    reason: "No qualifying EMA crossover",
    price,
    emaFast,
    emaSlow,
    rsi: currentRsi,
    time,
  };
}
