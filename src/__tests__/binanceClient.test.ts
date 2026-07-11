import { describe, expect, it } from "vitest";
import { quantizeQuantity } from "../exchange/binanceClient.js";

describe("quantizeQuantity", () => {
  it("rounds down to the nearest step size", () => {
    expect(quantizeQuantity(0.123456, 0.0001)).toBeCloseTo(0.1234, 8);
  });

  it("handles whole-number step sizes", () => {
    expect(quantizeQuantity(7.9, 1)).toBe(7);
  });

  it("never rounds up (would risk selling more than is held)", () => {
    const result = quantizeQuantity(1.999999, 0.01);
    expect(result).toBeLessThanOrEqual(1.999999);
    expect(result).toBeCloseTo(1.99, 8);
  });

  it("returns the input unchanged when step size is zero or negative", () => {
    expect(quantizeQuantity(1.23456789, 0)).toBeCloseTo(1.23456789);
  });
});
