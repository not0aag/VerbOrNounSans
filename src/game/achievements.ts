import type { Achievement, PlayerStats, SaveData } from "../shared/types.ts";

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-correct", title: "First insight", description: "Classify your first word correctly." },
  { id: "streak-10", title: "Ten in a row", description: "Reach a streak of 10." },
  { id: "perfect-level", title: "Perfect level", description: "Clear a classic level with no mistakes." },
  { id: "daily-done", title: "Daily scholar", description: "Finish a daily challenge." },
  { id: "streak-7", title: "Seven-day vrata", description: "Play on seven consecutive days." },
  { id: "review-20", title: "Patient reviewer", description: "Review 20 due cards." },
  { id: "lexicon-50", title: "Word collector", description: "See 50 unique words." },
  { id: "survivor-15", title: "Unbroken", description: "Score 15 in Survival." },
  { id: "time-200", title: "Swift tongue", description: "Score 200 in Time Attack." },
  { id: "master-10", title: "Daśa-siddhi", description: "Raise 10 words to 80% mastery." },
];

export function unlockAchievements(
  save: SaveData,
  extras: {
    lastCorrect?: boolean;
    streak?: number;
    perfectLevel?: boolean;
    dailyCompleted?: boolean;
    reviews?: number;
    uniqueSeen?: number;
    survivalScore?: number;
    timeScore?: number;
    masteredCount?: number;
  } = {},
): string[] {
  const unlocked = new Set(save.achievements);
  const stats: PlayerStats = save.stats;

  if (stats.correct >= 1 || extras.lastCorrect) unlocked.add("first-correct");
  if ((extras.streak ?? stats.bestStreak) >= 10) unlocked.add("streak-10");
  if (extras.perfectLevel) unlocked.add("perfect-level");
  if (extras.dailyCompleted || save.daily?.completed) unlocked.add("daily-done");
  if (stats.dailyStreak >= 7) unlocked.add("streak-7");
  if ((extras.reviews ?? 0) >= 20) unlocked.add("review-20");
  if ((extras.uniqueSeen ?? 0) >= 50) unlocked.add("lexicon-50");
  if ((extras.survivalScore ?? save.stats.modeBest.survival ?? 0) >= 15) unlocked.add("survivor-15");
  if ((extras.timeScore ?? save.stats.modeBest.timeAttack ?? 0) >= 200) unlocked.add("time-200");
  if ((extras.masteredCount ?? 0) >= 10) unlocked.add("master-10");

  return [...unlocked];
}
