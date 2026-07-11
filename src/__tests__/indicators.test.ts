import { describe, expect, it } from "vitest";
import { ema, macd, rsi, sma } from "../indicators.js";

describe("sma", () => {
  it("computes a simple moving average with correct warm-up NaNs", () => {
    const result = sma([1, 2, 3, 4, 5], 3);
    expect(result[0]).toBeNaN();
    expect(result[1]).toBeNaN();
    expect(result[2]).toBeCloseTo(2); // (1+2+3)/3
    expect(result[3]).toBeCloseTo(3); // (2+3+4)/3
    expect(result[4]).toBeCloseTo(4); // (3+4+5)/3
  });

  it("throws on a non-positive period", () => {
    expect(() => sma([1, 2, 3], 0)).toThrow();
  });
});

describe("ema", () => {
  it("seeds with the SMA and then applies the smoothing formula", () => {
    const values = [1, 2, 3, 4, 5, 6, 7];
    const result = ema(values, 3);
    expect(result[0]).toBeNaN();
    expect(result[1]).toBeNaN();
    expect(result[2]).toBeCloseTo(2); // seed = SMA(1,2,3)
    // multiplier = 2/(3+1) = 0.5
    expect(result[3]).toBeCloseTo((4 - 2) * 0.5 + 2); // 3
    expect(result[4]).toBeCloseTo((5 - 3) * 0.5 + 3); // 4
  });

  it("returns all-NaN when there isn't enough data", () => {
    const result = ema([1, 2], 5);
    expect(result.every((v) => Number.isNaN(v))).toBe(true);
  });
});

describe("rsi", () => {
  it("returns 100 when there are no losses in the window", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const result = rsi(values, 10);
    expect(result[10]).toBeCloseTo(100);
  });

  it("returns 0 when there are no gains in the window", () => {
    const values = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const result = rsi(values, 10);
    expect(result[10]).toBeCloseTo(0);
  });

  it("returns 50 for an alternating flat series", () => {
    // Alternating +1/-1 changes give equal average gain and loss.
    const values = [10, 11, 10, 11, 10, 11, 10, 11, 10, 11, 10];
    const result = rsi(values, 10);
    expect(result[10]).toBeCloseTo(50, 0);
  });
});

describe("macd", () => {
  it("produces a macd line equal to the difference of fast and slow EMA", () => {
    const values = Array.from({ length: 40 }, (_, i) => 100 + i);
    const { macdLine } = macd(values, 5, 10, 3);
    const firstValidIndex = macdLine.findIndex((v) => !Number.isNaN(v));
    expect(firstValidIndex).toBe(9); // slowPeriod - 1
    expect(macdLine[firstValidIndex]).toBeGreaterThan(0); // uptrend => fast EMA above slow EMA
  });

  it("aligns the signal line and histogram to the macd line", () => {
    const values = Array.from({ length: 40 }, (_, i) => 100 + Math.sin(i / 3) * 5);
    const { macdLine, signalLine, histogram } = macd(values, 5, 10, 3);
    for (let i = 0; i < values.length; i++) {
      if (!Number.isNaN(signalLine[i])) {
        expect(histogram[i]).toBeCloseTo(macdLine[i] - signalLine[i]);
      }
    }
  });
});
