import type { LexiconEntry } from "../shared/types.ts";
import { pickIndex, shuffle } from "./rng.ts";

export function buildDeck(
  words: LexiconEntry[],
  random: () => number = Math.random,
): LexiconEntry[] {
  return shuffle(words, random);
}

export function nextWord(
  deck: LexiconEntry[],
  currentId: string | null,
  random: () => number = Math.random,
): { word: LexiconEntry; remaining: LexiconEntry[] } {
  if (deck.length === 0) {
    throw new Error("Deck is empty");
  }
  const pool = currentId ? deck.filter((word) => word.id !== currentId) : deck;
  const source = pool.length > 0 ? pool : deck;
  const index = pickIndex(source.length, random);
  const word = source[index];
  const remaining = deck.filter((entry) => entry.id !== word.id);
  return { word, remaining };
}

export function refillIfNeeded(
  remaining: LexiconEntry[],
  source: LexiconEntry[],
  random: () => number = Math.random,
): LexiconEntry[] {
  return remaining.length > 0 ? remaining : buildDeck(source, random);
}
