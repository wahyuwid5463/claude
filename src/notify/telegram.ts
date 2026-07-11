import { telegram } from "../config.js";
import type { AssetConfig, Signal } from "../types.js";
import { formatSignal } from "./console.js";

export async function notifyTelegram(asset: AssetConfig, signal: Signal): Promise<void> {
  const url = `https://api.telegram.org/bot${telegram.botToken}/sendMessage`;
  const text = formatSignal(asset, signal);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: telegram.chatId,
      text,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Telegram notification failed: ${response.status} ${response.statusText} ${body}`);
  }
}
