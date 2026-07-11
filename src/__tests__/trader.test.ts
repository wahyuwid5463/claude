import { describe, expect, it } from "vitest";
import {
  computeStopLossPrice,
  computeTakeProfitPrice,
  isStopLossHit,
  isTakeProfitHit,
} from "../trader.js";
import type { Position } from "../types.js";

function makePosition(overrides: Partial<Position> = {}): Position {
  return {
    symbol: "BTCUSDT",
    executionSymbol: "BTCUSDT",
    quantity: 1,
    entryPrice: 100,
    stopLossPrice: 95,
    takeProfitPrice: 110,
    openedAt: 0,
    ...overrides,
  };
}

describe("computeStopLossPrice / computeTakeProfitPrice", () => {
  it("computes stop-loss below entry price by the given fraction", () => {
    expect(computeStopLossPrice(100, 0.05)).toBeCloseTo(95);
  });

  it("computes take-profit above entry price by the given fraction", () => {
    expect(computeTakeProfitPrice(100, 0.1)).toBeCloseTo(110);
  });
});

describe("isStopLossHit / isTakeProfitHit", () => {
  it("triggers stop-loss when price falls to or below the stop level", () => {
    const position = makePosition();
    expect(isStopLossHit(94, position)).toBe(true);
    expect(isStopLossHit(95, position)).toBe(true);
    expect(isStopLossHit(96, position)).toBe(false);
  });

  it("triggers take-profit when price rises to or above the target level", () => {
    const position = makePosition();
    expect(isTakeProfitHit(111, position)).toBe(true);
    expect(isTakeProfitHit(110, position)).toBe(true);
    expect(isTakeProfitHit(109, position)).toBe(false);
  });

  it("does not trigger either level for a price still within range", () => {
    const position = makePosition();
    expect(isStopLossHit(100, position)).toBe(false);
    expect(isTakeProfitHit(100, position)).toBe(false);
  });
});
