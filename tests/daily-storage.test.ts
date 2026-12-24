import { describe, expect, it } from "vitest";
import { dailyDeck, emojiGrid, shareText } from "../src/game/daily.ts";
import { createDefaultSave, migrateSave, touchDailyStreak } from "../src/game/storage.ts";
import { classicLevelFromScore, comboMultiplier, hasWonClassic, shouldLevelUp } from "../src/game/scoring.ts";
import type { LexiconEntry } from "../src/shared/types.ts";

function word(id: string, type: "noun" | "verb"): LexiconEntry {
  return {
    id,
    word: id,
    iast: id,
    type,
    english: id,
    level: 1,
    theme: "x",
    themeLabel: "X",
    hint: "h",
    explanation: "e",
    grammarNote: "g",
    example: { sanskrit: "अ", iast: "a", english: "a" },
    image: "/x.svg",
    ambiguous: false,
  };
}

const words = [
  word("n1", "noun"),
  word("n2", "noun"),
  word("n3", "noun"),
  word("n4", "noun"),
  word("n5", "noun"),
  word("n6", "noun"),
  word("v1", "verb"),
  word("v2", "verb"),
  word("v3", "verb"),
  word("v4", "verb"),
  word("v5", "verb"),
  word("v6", "verb"),
];

describe("daily challenge", () => {
  it("returns the same ten-word deck for a given date", () => {
    const a = dailyDeck(words, "2026-12-24").map((item) => item.id);
    const b = dailyDeck(words, "2026-12-24").map((item) => item.id);
    const c = dailyDeck(words, "2026-12-25").map((item) => item.id);
    expect(a).toEqual(b);
    expect(a).toHaveLength(10);
    expect(a).not.toEqual(c);
    expect(a.filter((id) => id.startsWith("n"))).toHaveLength(5);
  });

  it("builds a shareable emoji grid", () => {
    expect(emojiGrid([true, false, true])).toBe("🟩🟥🟩");
    expect(shareText("2026-12-24", 8, 10, "🟩")).toContain("8/10");
  });
});

describe("scoring and storage", () => {
  it("levels up every five classic insights and caps at the last level", () => {
    expect(shouldLevelUp(5, 1, 6)).toBe(true);
    expect(classicLevelFromScore(12, 6)).toBe(3);
    expect(hasWonClassic(30, 6)).toBe(true);
    expect(comboMultiplier(8)).toBe(3);
  });

  it("migrates unknown save payloads to a safe default", () => {
    const save = migrateSave({ stats: { xp: 12 }, settings: { theme: "dark" } });
    expect(save.version).toBe(1);
    expect(save.stats.xp).toBe(12);
    expect(save.settings.theme).toBe("dark");
    expect(save.settings.soundEnabled).toBe(true);
  });

  it("increments a consecutive daily streak", () => {
    let save = createDefaultSave();
    save = touchDailyStreak(save, "2026-12-23");
    save = touchDailyStreak(save, "2026-12-24");
    expect(save.stats.dailyStreak).toBe(2);
    save = touchDailyStreak(save, "2026-12-26");
    expect(save.stats.dailyStreak).toBe(1);
  });
});
