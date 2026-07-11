import { telegram } from "../config.js";

export async function notifyTelegram(text: string): Promise<void> {
  const url = `https://api.telegram.org/bot${telegram.botToken}/sendMessage`;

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
