import type { GameMode, LexiconEntry, RunRecord, SaveData } from "../shared/types.ts";
import { unlockAchievements } from "./achievements.ts";
import { createCard, masteryPercent, qualityFromAnswer, reviewCard, todayIso } from "./srs.ts";
import { playerLevelFromXp, xpForRound } from "./scoring.ts";
import { touchDailyStreak } from "./storage.ts";

export function recordAnswer(
  save: SaveData,
  word: LexiconEntry,
  correct: boolean,
  usedHint: boolean,
  today = todayIso(),
): SaveData {
  const next = touchDailyStreak(save, today);
  const stats = {
    ...next.stats,
    correct: next.stats.correct + (correct ? 1 : 0),
    incorrect: next.stats.incorrect + (correct ? 0 : 1),
  };
  const card = next.srs[word.id] ?? createCard(word.id, today);
  const srs = {
    ...next.srs,
    [word.id]: reviewCard(card, qualityFromAnswer(correct, usedHint), today),
  };
  const mistakes = correct
    ? next.mistakes.filter((id) => id !== word.id)
    : [...new Set([...next.mistakes, word.id])];

  const masteredCount = Object.values(srs).filter((entry) => masteryPercent(entry) >= 80).length;
  const updated: SaveData = { ...next, stats, srs, mistakes };
  return {
    ...updated,
    achievements: unlockAchievements(updated, {
      lastCorrect: correct,
      uniqueSeen: Object.keys(srs).length,
      masteredCount,
      reviews: Object.keys(srs).length,
    }),
  };
}

export function finishRun(
  save: SaveData,
  mode: GameMode,
  score: number,
  correct: number,
  incorrect: number,
  maxStreak: number,
  extras: { perfectLevel?: boolean; dailyCompleted?: boolean } = {},
): SaveData {
  const xpGain = xpForRound(correct, maxStreak, incorrect === 0 && correct > 0);
  const stats = {
    ...save.stats,
    gamesPlayed: save.stats.gamesPlayed + 1,
    xp: save.stats.xp + xpGain,
    bestStreak: Math.max(save.stats.bestStreak, maxStreak),
    modeBest: {
      ...save.stats.modeBest,
      [mode]: Math.max(save.stats.modeBest[mode] ?? 0, score),
    },
  };
  const run: RunRecord = {
    mode,
    score,
    accuracy: correct + incorrect === 0 ? 0 : Math.round((correct / (correct + incorrect)) * 100),
    maxStreak,
    date: new Date().toISOString(),
  };
  const leaderboard = [...save.leaderboard, run]
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);
  const updated: SaveData = { ...save, stats, leaderboard };
  return {
    ...updated,
    achievements: unlockAchievements(updated, {
      streak: maxStreak,
      perfectLevel: extras.perfectLevel,
      dailyCompleted: extras.dailyCompleted,
      survivalScore: mode === "survival" ? score : undefined,
      timeScore: mode === "timeAttack" ? score : undefined,
      uniqueSeen: Object.keys(updated.srs).length,
      masteredCount: Object.values(updated.srs).filter((card) => masteryPercent(card) >= 80).length,
    }),
  };
}

export function currentPlayerLevel(save: SaveData): number {
  return playerLevelFromXp(save.stats.xp);
}
