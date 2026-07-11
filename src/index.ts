import {
  assets,
  klineInterval,
  pollIntervalMs,
  strategyParams,
  tradingParams,
  isTelegramConfigured,
  isTradingActive,
  isBinanceTradingConfigured,
} from "./config.js";
import { runPollingLoop } from "./bot.js";
import { loadPositions } from "./positions.js";

async function main(): Promise<void> {
  console.log("XAU / Crypto signal bot starting");
  console.log(`Watching: ${assets.map((a) => a.label).join(", ")}`);
  console.log(`Interval: ${klineInterval}, polling every ${pollIntervalMs}ms`);
  console.log(
    `Strategy: EMA(${strategyParams.emaFastPeriod}/${strategyParams.emaSlowPeriod}) crossover ` +
      `+ RSI(${strategyParams.rsiPeriod}) filter [${strategyParams.rsiOversold}-${strategyParams.rsiOverbought}]`,
  );
  console.log(`Telegram notifications: ${isTelegramConfigured() ? "enabled" : "disabled"}`);

  if (isTradingActive()) {
    console.log(
      `Trading: LIVE — orders will be placed on Binance (${tradingParams.orderSizeUsdt} USDT/trade, ` +
        `SL ${tradingParams.stopLossPct * 100}% / TP ${tradingParams.takeProfitPct * 100}%)`,
    );
  } else if (tradingParams.enabled && !isBinanceTradingConfigured()) {
    console.log(
      "Trading: DRY-RUN — TRADING_ENABLED=true but BINANCE_API_KEY/SECRET are missing, so no real orders will be placed",
    );
  } else {
    console.log("Trading: DRY-RUN — signals only, no real orders will be placed");
  }

  await loadPositions();

  const controller = new AbortController();
  process.on("SIGINT", () => controller.abort());
  process.on("SIGTERM", () => controller.abort());

  runPollingLoop(assets, klineInterval, pollIntervalMs, strategyParams, controller.signal).catch(
    (err) => {
      console.error("Fatal error in polling loop:", err);
      process.exitCode = 1;
    },
  );
}

main();
