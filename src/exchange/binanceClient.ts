import { createHmac } from "node:crypto";
import { binance } from "../config.js";

interface SymbolFilters {
  stepSize: number;
  minQty: number;
  minNotional: number;
}

export interface OrderResult {
  symbol: string;
  side: "BUY" | "SELL";
  executedQty: number;
  cummulativeQuoteQty: number;
  fills: Array<{ price: string; qty: string }>;
}

function sign(queryString: string): string {
  return createHmac("sha256", binance.apiSecret).update(queryString).digest("hex");
}

async function signedRequest(
  method: "GET" | "POST",
  path: string,
  params: Record<string, string | number>,
): Promise<unknown> {
  const query = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    timestamp: String(Date.now()),
    recvWindow: "60000",
  });
  query.set("signature", sign(query.toString()));

  const url = `${binance.baseUrl}${path}?${query.toString()}`;
  const response = await fetch(url, {
    method,
    headers: { "X-MBX-APIKEY": binance.apiKey },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Binance ${method} ${path} failed: ${response.status} ${response.statusText} ${body}`);
  }

  return response.json();
}

export async function getPrice(symbol: string): Promise<number> {
  const url = `${binance.baseUrl}/api/v3/ticker/price?symbol=${symbol}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch price for ${symbol}: ${response.status} ${response.statusText}`);
  }
  const data = (await response.json()) as { price: string };
  return Number(data.price);
}

export async function getSymbolFilters(symbol: string): Promise<SymbolFilters> {
  const url = `${binance.baseUrl}/api/v3/exchangeInfo?symbol=${symbol}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch exchange info for ${symbol}: ${response.status} ${response.statusText}`);
  }
  const data = (await response.json()) as {
    symbols: Array<{ filters: Array<Record<string, string>> }>;
  };
  const filters = data.symbols[0]?.filters ?? [];

  const lotSize = filters.find((f) => f.filterType === "LOT_SIZE");
  const notional = filters.find(
    (f) => f.filterType === "MIN_NOTIONAL" || f.filterType === "NOTIONAL",
  );

  return {
    stepSize: Number(lotSize?.stepSize ?? "0.00000001"),
    minQty: Number(lotSize?.minQty ?? "0"),
    minNotional: Number(notional?.minNotional ?? notional?.minNotionalUp ?? "0"),
  };
}

/** Rounds a quantity down to the nearest exchange step size. */
export function quantizeQuantity(quantity: number, stepSize: number): number {
  if (stepSize <= 0) return quantity;
  const steps = Math.floor(quantity / stepSize);
  const decimals = Math.max(0, -Math.floor(Math.log10(stepSize)));
  return Number((steps * stepSize).toFixed(decimals));
}

/** Places a market BUY order sized by quote asset amount (e.g. spend 10 USDT). */
export async function placeMarketBuyByQuote(
  symbol: string,
  quoteOrderQty: number,
): Promise<OrderResult> {
  const data = (await signedRequest("POST", "/api/v3/order", {
    symbol,
    side: "BUY",
    type: "MARKET",
    quoteOrderQty: quoteOrderQty.toFixed(8),
  })) as {
    symbol: string;
    side: "BUY" | "SELL";
    executedQty: string;
    cummulativeQuoteQty: string;
    fills: Array<{ price: string; qty: string }>;
  };

  return {
    symbol: data.symbol,
    side: data.side,
    executedQty: Number(data.executedQty),
    cummulativeQuoteQty: Number(data.cummulativeQuoteQty),
    fills: data.fills,
  };
}

/** Places a market SELL order for an exact base asset quantity. */
export async function placeMarketSell(symbol: string, quantity: number): Promise<OrderResult> {
  const data = (await signedRequest("POST", "/api/v3/order", {
    symbol,
    side: "SELL",
    type: "MARKET",
    quantity: String(quantity),
  })) as {
    symbol: string;
    side: "BUY" | "SELL";
    executedQty: string;
    cummulativeQuoteQty: string;
    fills: Array<{ price: string; qty: string }>;
  };

  return {
    symbol: data.symbol,
    side: data.side,
    executedQty: Number(data.executedQty),
    cummulativeQuoteQty: Number(data.cummulativeQuoteQty),
    fills: data.fills,
  };
}
