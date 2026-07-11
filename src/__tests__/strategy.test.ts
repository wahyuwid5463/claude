import { describe, expect, it } from "vitest";
import { generateSignal } from "../strategy.js";
import type { Candle, StrategyParams } from "../types.js";

const params: StrategyParams = {
  emaFastPeriod: 3,
  emaSlowPeriod: 6,
  rsiPeriod: 6,
  rsiOverbought: 70,
  rsiOversold: 30,
};

function candlesFromCloses(closes: number[]): Candle[] {
  return closes.map((close, i) => ({
    openTime: i * 60_000,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
  }));
}

describe("generateSignal", () => {
  it("throws when there is not enough candle history", () => {
    expect(() => generateSignal(candlesFromCloses([1, 2, 3]), params)).toThrow();
  });

  it("emits BUY when price turns up sharply after a decline (bullish EMA crossover)", () => {
    // Fast EMA crosses above slow EMA exactly at the final candle (index 8).
    const closes = [100, 98, 96, 94, 92, 90, 89, 95, 105];
    const signal = generateSignal(candlesFromCloses(closes), params);
    expect(signal.action).toBe("BUY");
  });

  it("emits SELL when price turns down sharply after a rally (bearish EMA crossover)", () => {
    // Fast EMA crosses below slow EMA exactly at the final candle (index 8).
    const closes = [100, 102, 104, 106, 108, 110, 111, 105, 95];
    const signal = generateSignal(candlesFromCloses(closes), params);
    expect(signal.action).toBe("SELL");
  });

  it("emits HOLD for a flat, trendless series", () => {
    const closes = new Array(11).fill(100);
    const signal = generateSignal(candlesFromCloses(closes), params);
    expect(signal.action).toBe("HOLD");
  });

  it("suppresses BUY when RSI is already overbought", () => {
    const strictParams: StrategyParams = { ...params, rsiOverbought: 1 };
    const closes = [100, 98, 96, 94, 92, 90, 89, 95, 105];
    const signal = generateSignal(candlesFromCloses(closes), strictParams);
    expect(signal.action).not.toBe("BUY");
  });
});
