import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateLexicon } from "../src/game/validate.ts";
import type { LexiconFile } from "../src/shared/types.ts";

const lexicon = JSON.parse(readFileSync("data/words.json", "utf8")) as LexiconFile;

describe("Sanskrit lexicon", () => {
  it("passes schema validation", () => {
    expect(validateLexicon(lexicon)).toEqual([]);
  });

  it("contains at least 150 unique Sanskrit entries", () => {
    expect(lexicon.words.length).toBeGreaterThanOrEqual(150);
    expect(new Set(lexicon.words.map((word) => word.id)).size).toBe(lexicon.words.length);
    expect(lexicon.language).toBe("sa");
  });

  it("keeps every level roughly balanced between nouns and verbs", () => {
    for (const level of lexicon.levels) {
      const words = lexicon.words.filter((word) => word.level === level.level);
      const nouns = words.filter((word) => word.type === "noun").length;
      const verbs = words.filter((word) => word.type === "verb").length;
      expect(nouns).toBe(verbs);
      expect(words.length).toBeGreaterThan(0);
    }
  });

  it("gives every word IAST, a gloss, grammar, and an example sentence", () => {
    for (const word of lexicon.words) {
      expect(word.iast.length).toBeGreaterThan(0);
      expect(word.english.length).toBeGreaterThan(0);
      expect(word.example.sanskrit.length).toBeGreaterThan(0);
      expect(word.image.endsWith(".svg")).toBe(true);
    }
  });
});
