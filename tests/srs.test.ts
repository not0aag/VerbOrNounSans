import { describe, expect, it } from "vitest";
import { createCard, dueCards, isDue, qualityFromAnswer, reviewCard } from "../src/game/srs.ts";

describe("SM-2 scheduler", () => {
  it("schedules a first successful review for the next day", () => {
    const card = reviewCard(createCard("pathati", "2026-12-24"), 5, "2026-12-24");
    expect(card.repetitions).toBe(1);
    expect(card.interval).toBe(1);
    expect(card.due).toBe("2026-12-25");
  });

  it("resets repetitions after a lapse", () => {
    let card = reviewCard(createCard("pathati", "2026-12-24"), 5, "2026-12-24");
    card = reviewCard(card, 5, "2026-12-25");
    card = reviewCard(card, 1, "2026-12-31");
    expect(card.repetitions).toBe(0);
    expect(card.lapses).toBe(1);
    expect(card.interval).toBe(1);
  });

  it("treats a hinted correct answer as a weaker quality", () => {
    expect(qualityFromAnswer(true, true)).toBe(3);
    expect(qualityFromAnswer(true, false)).toBe(5);
    expect(qualityFromAnswer(false, false)).toBe(1);
  });

  it("returns only due cards", () => {
    const cards = {
      a: { ...createCard("a", "2026-12-20"), due: "2026-12-20" },
      b: { ...createCard("b", "2026-12-24"), due: "2026-12-30" },
    };
    expect(dueCards(cards, "2026-12-24").map((card) => card.id)).toEqual(["a"]);
    expect(isDue(cards.b, "2026-12-24")).toBe(false);
  });
});
