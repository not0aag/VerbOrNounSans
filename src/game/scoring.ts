export const CLASSIC_LIVES = 3;
export const CLASSIC_LEVEL_SIZE = 5;
export const TIME_ATTACK_SECONDS = 60;
export const HINT_LIFE_COST = 1;

export function comboMultiplier(streak: number): number {
  if (streak >= 12) return 4;
  if (streak >= 8) return 3;
  if (streak >= 4) return 2;
  return 1;
}

export function scoreForCorrect(streakAfterHit: number, mode: "classic" | "timeAttack" | "survival" | "daily" | "practice" | "review" | "sentence"): number {
  if (mode === "timeAttack") {
    return 10 * comboMultiplier(streakAfterHit);
  }
  if (mode === "survival") {
    return 15 + Math.min(streakAfterHit, 20);
  }
  return 10;
}

export function xpForRound(correct: number, maxStreak: number, perfect: boolean): number {
  return correct * 8 + maxStreak * 2 + (perfect ? 25 : 0);
}

export function playerLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 40)) + 1);
}

export function accuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  if (total === 0) return 0;
  return Math.round((correct / total) * 100);
}

export function classicLevelFromScore(correctCount: number, maxLevel: number): number {
  const raw = Math.floor(correctCount / CLASSIC_LEVEL_SIZE) + 1;
  return Math.min(Math.max(raw, 1), maxLevel);
}

export function shouldLevelUp(correctCount: number, currentLevel: number, maxLevel: number): boolean {
  return correctCount > 0 && correctCount % CLASSIC_LEVEL_SIZE === 0 && currentLevel < maxLevel;
}

export function hasWonClassic(correctCount: number, maxLevel: number): boolean {
  return correctCount >= maxLevel * CLASSIC_LEVEL_SIZE;
}
