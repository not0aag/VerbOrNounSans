import type { LexiconEntry } from "../shared/types.ts";
import { hashString, mulberry32, shuffle } from "./rng.ts";

export const DAILY_SIZE = 10;

export function dailySeed(dateIso: string): number {
  return hashString(`sabdaviveka:${dateIso}`);
}

export function dailyDeck(words: LexiconEntry[], dateIso: string): LexiconEntry[] {
  const random = mulberry32(dailySeed(dateIso));
  const nouns = shuffle(
    words.filter((word) => word.type === "noun"),
    random,
  );
  const verbs = shuffle(
    words.filter((word) => word.type === "verb"),
    random,
  );
  const half = Math.floor(DAILY_SIZE / 2);
  const picked = [...nouns.slice(0, half), ...verbs.slice(0, half)];
  return shuffle(picked, random);
}

export function emojiGrid(results: boolean[]): string {
  return results.map((ok) => (ok ? "🟩" : "🟥")).join("");
}

export function shareText(dateIso: string, score: number, total: number, grid: string): string {
  return `Śabdaviveka ${dateIso}\n${score}/${total}\n${grid}`;
}
