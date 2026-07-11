import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssetConfig, Signal, TradingParams } from "../types.js";

const store = new Map<string, import("../types.js").Position>();

vi.mock("../positions.js", () => ({
  getPosition: (symbol: string) => store.get(symbol),
  setPosition: async (position: import("../types.js").Position) => {
    store.set(position.symbol, position);
  },
  clearPosition: async (symbol: string) => {
    store.delete(symbol);
  },
}));

const { handleSignal, checkStopLossTakeProfit } = await import("../trader.js");

const asset: AssetConfig = {
  label: "BTC/USDT",
  assetClass: "crypto",
  symbol: "BTCUSDT",
  executionSymbol: "BTCUSDT",
};

const params: TradingParams = {
  enabled: false,
  orderSizeUsdt: 10,
  stopLossPct: 0.05,
  takeProfitPct: 0.1,
};

function makeSignal(action: Signal["action"], price: number): Signal {
  return { action, reason: "test", price, emaFast: price, emaSlow: price, rsi: 50, time: 0 };
}

describe("trader (dry-run, tradingActive=false)", () => {
  beforeEach(() => {
    store.clear();
  });

  it("opens a virtual position on BUY and reports SL/TP levels", async () => {
    const message = await handleSignal(asset, makeSignal("BUY", 100), params, false);
    expect(message).toContain("DRY-RUN BUY");
    expect(message).toContain("SL 95.00");
    expect(message).toContain("TP 110.00");
    expect(store.get("BTCUSDT")?.quantity).toBeCloseTo(0.1); // 10 USDT / 100
  });

  it("ignores a second BUY while a position is already open", async () => {
    await handleSignal(asset, makeSignal("BUY", 100), params, false);
    const second = await handleSignal(asset, makeSignal("BUY", 105), params, false);
    expect(second).toBeNull();
    expect(store.get("BTCUSDT")?.entryPrice).toBe(100); // unchanged
  });

  it("closes the position on a SELL signal and reports P&L", async () => {
    await handleSignal(asset, makeSignal("BUY", 100), params, false);
    const message = await handleSignal(asset, makeSignal("SELL", 120), params, false);
    expect(message).toContain("DRY-RUN SELL (sell signal)");
    expect(message).toContain("+2.00 USDT"); // (120-100) * 0.1
    expect(store.has("BTCUSDT")).toBe(false);
  });

  it("does nothing on SELL when there is no open position", async () => {
    const message = await handleSignal(asset, makeSignal("SELL", 120), params, false);
    expect(message).toBeNull();
  });

  it("auto-closes on stop-loss breach", async () => {
    await handleSignal(asset, makeSignal("BUY", 100), params, false);
    const message = await checkStopLossTakeProfit(asset, 94, false);
    expect(message).toContain("DRY-RUN SELL (stop-loss)");
    expect(message).toContain("-0.60 USDT"); // (94-100) * 0.1
    expect(store.has("BTCUSDT")).toBe(false);
  });

  it("auto-closes on take-profit breach", async () => {
    await handleSignal(asset, makeSignal("BUY", 100), params, false);
    const message = await checkStopLossTakeProfit(asset, 111, false);
    expect(message).toContain("DRY-RUN SELL (take-profit)");
    expect(store.has("BTCUSDT")).toBe(false);
  });

  it("does nothing when price stays within the SL/TP range", async () => {
    await handleSignal(asset, makeSignal("BUY", 100), params, false);
    const message = await checkStopLossTakeProfit(asset, 102, false);
    expect(message).toBeNull();
    expect(store.has("BTCUSDT")).toBe(true);
  });
});
