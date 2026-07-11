import { appendFile } from "node:fs/promises";

const LOG_FILE = "signals.log";

export async function notifyConsole(message: string): Promise<void> {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);
  try {
    await appendFile(LOG_FILE, `${line}\n`, "utf8");
  } catch (err) {
    console.error(`[console] failed to write to ${LOG_FILE}:`, (err as Error).message);
  }
}
