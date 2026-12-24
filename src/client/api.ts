import { assertLexicon } from "../game/validate.ts";
import type { LexiconFile } from "../shared/types.ts";

export async function fetchLexicon(): Promise<LexiconFile> {
  const endpoints = ["/api/words", "/data/words.json"];
  let lastError: unknown;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) continue;
      const data = (await response.json()) as unknown;
      assertLexicon(data);
      return data;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Unable to load the Sanskrit lexicon");
}
