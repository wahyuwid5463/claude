import {
  getSymbolFilters,
  placeMarketBuyByQuote,
  placeMarketSell,
  quantizeQuantity,
} from "./exchange/binanceClient.js";
import { clearPosition, getPosition, setPosition } from "./positions.js";
import type { AssetConfig, Position, Signal, TradingParams } from "./types.js";

export function computeStopLossPrice(entryPrice: number, stopLossPct: number): number {
  return entryPrice * (1 - stopLossPct);
}

export function computeTakeProfitPrice(entryPrice: number, takeProfitPct: number): number {
  return entryPrice * (1 + takeProfitPct);
}

export function isStopLossHit(currentPrice: number, position: Position): boolean {
  return currentPrice <= position.stopLossPrice;
}

export function isTakeProfitHit(currentPrice: number, position: Position): boolean {
  return currentPrice >= position.takeProfitPrice;
}

/**
 * Opens a position on a BUY signal. No-op (returns null) if a position for
 * this asset is already open. When `tradingActive` is false this only
 * tracks a virtual position (dry-run) and never calls the exchange.
 */
export async function openPosition(
  asset: AssetConfig,
  signal: Signal,
  params: TradingParams,
  tradingActive: boolean,
): Promise<string | null> {
  if (getPosition(asset.symbol)) {
    return null;
  }

  let entryPrice: number;
  let quantity: number;

  if (tradingActive) {
    const order = await placeMarketBuyByQuote(asset.executionSymbol, params.orderSizeUsdt);
    if (order.executedQty <= 0) {
      throw new Error(`Buy order for ${asset.executionSymbol} did not fill`);
    }
    entryPrice = order.cummulativeQuoteQty / order.executedQty;
    quantity = order.executedQty;
  } else {
    entryPrice = signal.price;
    quantity = params.orderSizeUsdt / signal.price;
  }

  const position: Position = {
    symbol: asset.symbol,
    executionSymbol: asset.executionSymbol,
    quantity,
    entryPrice,
    stopLossPrice: computeStopLossPrice(entryPrice, params.stopLossPct),
    takeProfitPrice: computeTakeProfitPrice(entryPrice, params.takeProfitPct),
    openedAt: signal.time,
  };
  await setPosition(position);

  const mode = tradingActive ? "LIVE" : "DRY-RUN";
  return (
    `[${asset.label}] ${mode} BUY ${quantity.toFixed(6)} @ ${entryPrice.toFixed(2)} ` +
    `(SL ${position.stopLossPrice.toFixed(2)} / TP ${position.takeProfitPrice.toFixed(2)})`
  );
}

/**
 * Closes an open position, whether triggered by a SELL signal, a
 * stop-loss, or a take-profit. When `tradingActive` is false this only
 * clears the virtual position and reports the P&L using `exitPriceHint`.
 */
export async function closePosition(
  asset: AssetConfig,
  position: Position,
  exitPriceHint: number,
  reason: string,
  tradingActive: boolean,
): Promise<string> {
  let exitPrice: number;

  if (tradingActive) {
    const filters = await getSymbolFilters(position.executionSymbol);
    const quantity = quantizeQuantity(position.quantity, filters.stepSize);
    const order = await placeMarketSell(position.executionSymbol, quantity);
    if (order.executedQty <= 0) {
      throw new Error(`Sell order for ${position.executionSymbol} did not fill`);
    }
    exitPrice = order.cummulativeQuoteQty / order.executedQty;
  } else {
    exitPrice = exitPriceHint;
  }

  await clearPosition(asset.symbol);

  const pnl = (exitPrice - position.entryPrice) * position.quantity;
  const pnlPct = ((exitPrice - position.entryPrice) / position.entryPrice) * 100;
  const mode = tradingActive ? "LIVE" : "DRY-RUN";
  const sign = pnl >= 0 ? "+" : "";

  return (
    `[${asset.label}] ${mode} SELL (${reason}) ${position.quantity.toFixed(6)} @ ${exitPrice.toFixed(2)} ` +
    `— P&L ${sign}${pnl.toFixed(2)} USDT (${sign}${pnlPct.toFixed(2)}%)`
  );
}

/** Acts on a fresh BUY/SELL signal. Returns null for HOLD or when there's nothing to do. */
export async function handleSignal(
  asset: AssetConfig,
  signal: Signal,
  params: TradingParams,
  tradingActive: boolean,
): Promise<string | null> {
  if (signal.action === "BUY") {
    return openPosition(asset, signal, params, tradingActive);
  }

  if (signal.action === "SELL") {
    const position = getPosition(asset.symbol);
    if (!position) return null;
    return closePosition(asset, position, signal.price, "sell signal", tradingActive);
  }

  return null;
}

/** Checks the open position (if any) against its stop-loss/take-profit levels. */
export async function checkStopLossTakeProfit(
  asset: AssetConfig,
  currentPrice: number,
  tradingActive: boolean,
): Promise<string | null> {
  const position = getPosition(asset.symbol);
  if (!position) return null;

  if (isStopLossHit(currentPrice, position)) {
    return closePosition(asset, position, currentPrice, "stop-loss", tradingActive);
  }
  if (isTakeProfitHit(currentPrice, position)) {
    return closePosition(asset, position, currentPrice, "take-profit", tradingActive);
  }
  return null;
}
