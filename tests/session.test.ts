import { describe, expect, it } from "vitest";
import { mulberry32 } from "../src/game/rng.ts";
import {
  advanceSession,
  answerCurrent,
  createSession,
  tickTimer,
  useHint,
} from "../src/game/session.ts";
import type { LexiconEntry } from "../src/shared/types.ts";

function entry(id: string, type: "noun" | "verb"): LexiconEntry {
  return {
    id,
    word: id,
    iast: id,
    type,
    english: id,
    level: 1,
    theme: "grha",
    themeLabel: "Home",
    hint: "hint",
    explanation: "explanation",
    grammarNote: "note",
    example: { sanskrit: "अ", iast: "a", english: "a" },
    image: "/assets/icons/book.svg",
    ambiguous: false,
    ...(type === "noun" ? { gender: "n" as const } : { dhatu: "पठ्", dhatuIast: "paṭh" }),
  };
}

const words = [entry("n1", "noun"), entry("v1", "verb"), entry("n2", "noun"), entry("v2", "verb")];

describe("session engine", () => {
  it("starts classic mode with three lives and a current word", () => {
    const session = createSession({ mode: "classic", words, maxLevel: 6, random: mulberry32(1) });
    expect(session.lives).toBe(3);
    expect(session.current).not.toBeNull();
    expect(session.over).toBe(false);
  });

  it("advances after a wrong answer once feedback is dismissed", () => {
    let session = createSession({ mode: "classic", words, maxLevel: 6, random: mulberry32(2) });
    const first = session.current?.id;
    const wrong = session.current?.type === "noun" ? "verb" : "noun";
    session = answerCurrent(session, wrong);
    expect(session.lives).toBe(2);
    expect(session.locked).toBe(true);
    session = advanceSession(session, mulberry32(3));
    expect(session.current?.id).not.toBe(first);
    expect(session.locked).toBe(false);
  });

  it("never asks for a missing classic level", () => {
    let session = createSession({ mode: "classic", words, maxLevel: 2, random: mulberry32(4) });
    for (let i = 0; i < 10; i += 1) {
      const type = session.current?.type ?? "noun";
      session = answerCurrent(session, type);
      if (session.over) break;
      session = advanceSession(session, mulberry32(5 + i));
    }
    expect(session.level).toBeLessThanOrEqual(2);
    expect(session.won).toBe(true);
  });

  it("ends survival after one mistake", () => {
    let session = createSession({ mode: "survival", words, maxLevel: 6, random: mulberry32(6) });
    const wrong = session.current?.type === "noun" ? "verb" : "noun";
    session = answerCurrent(session, wrong);
    expect(session.over).toBe(true);
  });

  it("ends time attack when the clock reaches zero", () => {
    let session = createSession({ mode: "timeAttack", words, maxLevel: 6, random: mulberry32(7) });
    session = { ...session, timeLeft: 1 };
    session = tickTimer(session);
    expect(session.timeLeft).toBe(0);
    expect(session.over).toBe(true);
  });

  it("lets a hint spend a classic life", () => {
    let session = createSession({ mode: "classic", words, maxLevel: 6, random: mulberry32(8) });
    session = useHint(session);
    expect(session.hintUsed).toBe(true);
    expect(session.lives).toBe(2);
  });
});
