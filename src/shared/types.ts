export type WordType = "noun" | "verb";
export type Gender = "m" | "f" | "n";
export type GameMode =
  | "classic"
  | "timeAttack"
  | "survival"
  | "daily"
  | "practice"
  | "review"
  | "sentence";

export interface ExampleSentence {
  sanskrit: string;
  iast: string;
  english: string;
}

export interface LexiconEntry {
  id: string;
  word: string;
  iast: string;
  type: WordType;
  english: string;
  level: number;
  theme: string;
  themeLabel: string;
  hint: string;
  explanation: string;
  grammarNote: string;
  example: ExampleSentence;
  image: string;
  ambiguous: boolean;
  gender?: Gender;
  dhatu?: string;
  dhatuIast?: string;
  ambiguityNote?: string;
}

export interface LevelInfo {
  level: number;
  theme: string;
  themeLabel: string;
  themeSa: string;
  wordIds: string[];
}

export interface LexiconFile {
  language: "sa";
  title: string;
  count: number;
  levels: LevelInfo[];
  words: LexiconEntry[];
}

export interface SrsCard {
  id: string;
  ease: number;
  interval: number;
  repetitions: number;
  due: string;
  lapses: number;
  lastQuality: number;
}

export interface RunRecord {
  mode: GameMode;
  score: number;
  accuracy: number;
  maxStreak: number;
  date: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
}

export interface PlayerSettings {
  theme: "light" | "dark" | "manuscript";
  soundEnabled: boolean;
  volume: number;
  showIast: boolean;
  showGloss: boolean;
  speechEnabled: boolean;
}

export interface DailyResult {
  date: string;
  score: number;
  total: number;
  grid: string;
  completed: boolean;
}

export interface PlayerStats {
  gamesPlayed: number;
  correct: number;
  incorrect: number;
  bestStreak: number;
  xp: number;
  dailyStreak: number;
  lastPlayDate: string | null;
  calendar: string[];
  modeBest: Partial<Record<GameMode, number>>;
}

export interface SaveData {
  version: 1;
  settings: PlayerSettings;
  stats: PlayerStats;
  srs: Record<string, SrsCard>;
  mistakes: string[];
  achievements: string[];
  leaderboard: RunRecord[];
  daily: DailyResult | null;
}
