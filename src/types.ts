export interface Candle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type AssetClass = "crypto" | "metal";

export interface AssetConfig {
  /** Human-readable label, e.g. "BTC/USDT" or "XAU/USD" */
  label: string;
  assetClass: AssetClass;
  /** Symbol used to fetch price/candle data, e.g. "BTCUSDT" or "XAUUSD" */
  symbol: string;
  /**
   * Actual tradable Binance symbol used when placing orders. Gold has no
   * direct spot pair on Binance, so orders for it execute against
   * PAXGUSDT (PAX Gold, backed 1:1 by physical gold) instead.
   */
  executionSymbol: string;
}

export type SignalAction = "BUY" | "SELL" | "HOLD";

export interface StrategyParams {
  emaFastPeriod: number;
  emaSlowPeriod: number;
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
}

export interface Signal {
  action: SignalAction;
  reason: string;
  price: number;
  emaFast: number;
  emaSlow: number;
  rsi: number;
  time: number;
}

export interface Position {
  /** Data symbol of the asset this position is for (matches AssetConfig.symbol) */
  symbol: string;
  /** Binance symbol the order was actually placed on */
  executionSymbol: string;
  quantity: number;
  entryPrice: number;
  stopLossPrice: number;
  takeProfitPrice: number;
  openedAt: number;
}

export interface TradingParams {
  enabled: boolean;
  orderSizeUsdt: number;
  stopLossPct: number;
  takeProfitPct: number;
}
