import type { PlayerSettings, PlayerStats, SaveData } from "../shared/types.ts";

export const STORAGE_KEY = "sabdaviveka.save.v1";
export const SAVE_VERSION = 1 as const;

export const DEFAULT_SETTINGS: PlayerSettings = {
  theme: "manuscript",
  soundEnabled: true,
  volume: 0.6,
  showIast: true,
  showGloss: false,
  speechEnabled: true,
};

export const DEFAULT_STATS: PlayerStats = {
  gamesPlayed: 0,
  correct: 0,
  incorrect: 0,
  bestStreak: 0,
  xp: 0,
  dailyStreak: 0,
  lastPlayDate: null,
  calendar: [],
  modeBest: {},
};

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    stats: { ...DEFAULT_STATS, calendar: [], modeBest: {} },
    srs: {},
    mistakes: [],
    achievements: [],
    leaderboard: [],
    daily: null,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function migrateSave(raw: unknown): SaveData {
  const fallback = createDefaultSave();
  if (!isObject(raw)) return fallback;

  const settings = isObject(raw.settings) ? raw.settings : {};
  const stats = isObject(raw.stats) ? raw.stats : {};

  return {
    version: SAVE_VERSION,
    settings: {
      theme: settings.theme === "light" || settings.theme === "dark" || settings.theme === "manuscript"
        ? settings.theme
        : fallback.settings.theme,
      soundEnabled: typeof settings.soundEnabled === "boolean" ? settings.soundEnabled : fallback.settings.soundEnabled,
      volume: typeof settings.volume === "number" ? Math.min(1, Math.max(0, settings.volume)) : fallback.settings.volume,
      showIast: typeof settings.showIast === "boolean" ? settings.showIast : fallback.settings.showIast,
      showGloss: typeof settings.showGloss === "boolean" ? settings.showGloss : fallback.settings.showGloss,
      speechEnabled: typeof settings.speechEnabled === "boolean" ? settings.speechEnabled : fallback.settings.speechEnabled,
    },
    stats: {
      gamesPlayed: Number(stats.gamesPlayed) || 0,
      correct: Number(stats.correct) || 0,
      incorrect: Number(stats.incorrect) || 0,
      bestStreak: Number(stats.bestStreak) || 0,
      xp: Number(stats.xp) || 0,
      dailyStreak: Number(stats.dailyStreak) || 0,
      lastPlayDate: typeof stats.lastPlayDate === "string" ? stats.lastPlayDate : null,
      calendar: Array.isArray(stats.calendar) ? stats.calendar.filter((d) => typeof d === "string") : [],
      modeBest: isObject(stats.modeBest) ? (stats.modeBest as PlayerStats["modeBest"]) : {},
    },
    srs: isObject(raw.srs) ? (raw.srs as SaveData["srs"]) : {},
    mistakes: Array.isArray(raw.mistakes) ? raw.mistakes.filter((id) => typeof id === "string") : [],
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements.filter((id) => typeof id === "string")
      : [],
    leaderboard: Array.isArray(raw.leaderboard) ? (raw.leaderboard as SaveData["leaderboard"]) : [],
    daily: isObject(raw.daily) ? (raw.daily as unknown as SaveData["daily"]) : null,
  };
}

export function loadSave(storage: Pick<Storage, "getItem"> = localStorage): SaveData {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return migrateSave(JSON.parse(raw) as unknown);
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData, storage: Pick<Storage, "setItem"> = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(save));
}

export function exportSave(save: SaveData): string {
  return JSON.stringify(save, null, 2);
}

export function importSave(json: string): SaveData {
  return migrateSave(JSON.parse(json) as unknown);
}

export function touchDailyStreak(save: SaveData, today: string): SaveData {
  const stats = { ...save.stats, calendar: [...save.stats.calendar] };
  if (!stats.calendar.includes(today)) {
    stats.calendar.push(today);
  }
  if (stats.lastPlayDate === today) {
    return { ...save, stats };
  }
  if (!stats.lastPlayDate) {
    stats.dailyStreak = 1;
  } else {
    const previous = new Date(`${stats.lastPlayDate}T00:00:00.000Z`);
    const current = new Date(`${today}T00:00:00.000Z`);
    const diff = Math.round((current.getTime() - previous.getTime()) / 86_400_000);
    stats.dailyStreak = diff === 1 ? stats.dailyStreak + 1 : 1;
  }
  stats.lastPlayDate = today;
  return { ...save, stats };
}
