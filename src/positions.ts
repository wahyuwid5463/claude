import { readFile, writeFile } from "node:fs/promises";
import type { Position } from "./types.js";

const POSITIONS_FILE = process.env.POSITIONS_FILE ?? "positions.json";

const openPositions = new Map<string, Position>();
let loaded = false;

export async function loadPositions(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await readFile(POSITIONS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Position[];
    for (const position of parsed) {
      openPositions.set(position.symbol, position);
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error(`[positions] failed to load ${POSITIONS_FILE}:`, (err as Error).message);
    }
  }
}

async function persist(): Promise<void> {
  const all = Array.from(openPositions.values());
  try {
    await writeFile(POSITIONS_FILE, JSON.stringify(all, null, 2), "utf8");
  } catch (err) {
    console.error(`[positions] failed to save ${POSITIONS_FILE}:`, (err as Error).message);
  }
}

export function getPosition(symbol: string): Position | undefined {
  return openPositions.get(symbol);
}

export async function setPosition(position: Position): Promise<void> {
  openPositions.set(position.symbol, position);
  await persist();
}

export async function clearPosition(symbol: string): Promise<void> {
  openPositions.delete(symbol);
  await persist();
}
