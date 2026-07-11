import { assets, klineInterval, pollIntervalMs, strategyParams, isTelegramConfigured } from "./config.js";
import { runPollingLoop } from "./bot.js";

function main(): void {
  console.log("XAU / Crypto signal bot starting");
  console.log(`Watching: ${assets.map((a) => a.label).join(", ")}`);
  console.log(`Interval: ${klineInterval}, polling every ${pollIntervalMs}ms`);
  console.log(
    `Strategy: EMA(${strategyParams.emaFastPeriod}/${strategyParams.emaSlowPeriod}) crossover ` +
      `+ RSI(${strategyParams.rsiPeriod}) filter [${strategyParams.rsiOversold}-${strategyParams.rsiOverbought}]`,
  );
  console.log(`Telegram notifications: ${isTelegramConfigured() ? "enabled" : "disabled"}`);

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
