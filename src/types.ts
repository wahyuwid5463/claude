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
  /** Exchange symbol used to fetch data, e.g. "BTCUSDT" or "PAXGUSDT" */
  symbol: string;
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
