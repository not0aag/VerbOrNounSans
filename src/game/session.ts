import type { GameMode, LexiconEntry, WordType } from "../shared/types.ts";
import { buildDeck, nextWord, refillIfNeeded } from "./deck.ts";
import {
  CLASSIC_LIVES,
  HINT_LIFE_COST,
  TIME_ATTACK_SECONDS,
  classicLevelFromScore,
  hasWonClassic,
  scoreForCorrect,
  shouldLevelUp,
} from "./scoring.ts";

export interface SessionConfig {
  mode: GameMode;
  words: LexiconEntry[];
  maxLevel: number;
  random?: () => number;
}

export interface SessionState {
  mode: GameMode;
  maxLevel: number;
  lives: number;
  score: number;
  correct: number;
  incorrect: number;
  streak: number;
  maxStreak: number;
  level: number;
  current: LexiconEntry | null;
  deck: LexiconEntry[];
  source: LexiconEntry[];
  hintUsed: boolean;
  locked: boolean;
  over: boolean;
  won: boolean;
  timeLeft: number;
  answers: boolean[];
  mistakes: LexiconEntry[];
  levelMistakes: number;
  perfectLevel: boolean;
}

export function createSession(config: SessionConfig): SessionState {
  const random = config.random ?? Math.random;
  const source = config.words;
  const deck = config.mode === "daily" ? source.slice(1) : buildDeck(source, random);
  const first = config.mode === "daily"
    ? { word: source[0], remaining: deck }
    : nextWord(deck, null, random);
  if (!first.word) {
    throw new Error("Cannot start a session without words");
  }
  return {
    mode: config.mode,
    maxLevel: config.maxLevel,
    lives: config.mode === "survival" ? 1 : CLASSIC_LIVES,
    score: 0,
    correct: 0,
    incorrect: 0,
    streak: 0,
    maxStreak: 0,
    level: 1,
    current: first.word,
    deck: first.remaining,
    source,
    hintUsed: false,
    locked: false,
    over: false,
    won: false,
    timeLeft: TIME_ATTACK_SECONDS,
    answers: [],
    mistakes: [],
    levelMistakes: 0,
    perfectLevel: false,
  };
}

export function useHint(state: SessionState): SessionState {
  if (state.over || !state.current || state.hintUsed) return state;
  const lives = state.mode === "classic" || state.mode === "sentence" ? state.lives - HINT_LIFE_COST : state.lives;
  const over = (state.mode === "classic" || state.mode === "sentence") && lives <= 0;
  return { ...state, hintUsed: true, lives, over, won: false };
}

export function answerCurrent(state: SessionState, guess: WordType): SessionState {
  if (state.over || state.locked || !state.current) return state;
  const correct = state.current.type === guess;
  const streak = correct ? state.streak + 1 : 0;
  const maxStreak = Math.max(state.maxStreak, streak);
  const score = correct ? state.score + scoreForCorrect(streak, state.mode) : state.score;
  const lives = correct
    ? state.lives
    : state.mode === "practice" || state.mode === "review" || state.mode === "timeAttack" || state.mode === "daily"
      ? state.lives
      : state.lives - 1;
  const mistakes = correct ? state.mistakes : [...state.mistakes, state.current];
  const answers = state.mode === "daily" ? [...state.answers, correct] : state.answers;
  const levelMistakes = correct ? state.levelMistakes : state.levelMistakes + 1;

  let next: SessionState = {
    ...state,
    score,
    correct: state.correct + (correct ? 1 : 0),
    incorrect: state.incorrect + (correct ? 0 : 1),
    streak,
    maxStreak,
    lives,
    hintUsed: false,
    locked: true,
    answers,
    mistakes,
    levelMistakes,
  };

  if (state.mode === "classic" || state.mode === "sentence") {
    if (lives <= 0) {
      return { ...next, over: true, won: false };
    }
    if (correct && shouldLevelUp(next.correct, state.level, state.maxLevel)) {
      next = {
        ...next,
        level: state.level + 1,
        perfectLevel: state.levelMistakes === 0,
        levelMistakes: 0,
      };
    } else if (correct) {
      next = {
        ...next,
        level: classicLevelFromScore(next.correct, state.maxLevel),
      };
    }
    if (correct && hasWonClassic(next.correct, state.maxLevel)) {
      return { ...next, over: true, won: true };
    }
  }

  if (state.mode === "survival" && !correct) {
    return { ...next, over: true, won: false };
  }

  if (state.mode === "daily" && next.answers.length >= state.source.length) {
    return { ...next, over: true, won: next.incorrect === 0 };
  }

  return next;
}

export function advanceSession(state: SessionState, random: () => number = Math.random): SessionState {
  if (state.over) return state;
  if (state.mode === "daily") {
    const remaining = state.source.filter((_, index) => index >= state.answers.length);
    const current = remaining[0] ?? null;
    return { ...state, current, locked: false, hintUsed: false };
  }

  const pool = refillIfNeeded(state.deck, state.source, random);
  const drawn = nextWord(pool, state.current?.id ?? null, random);
  return {
    ...state,
    current: drawn.word,
    deck: drawn.remaining,
    locked: false,
    hintUsed: false,
  };
}

export function tickTimer(state: SessionState): SessionState {
  if (state.mode !== "timeAttack" || state.over) return state;
  const timeLeft = Math.max(0, state.timeLeft - 1);
  return { ...state, timeLeft, over: timeLeft === 0, won: timeLeft === 0 };
}

export function wordsForClassicLevel(words: LexiconEntry[], level: number, maxLevel: number): LexiconEntry[] {
  const clamped = Math.min(Math.max(level, 1), maxLevel);
  const pool = words.filter((word) => word.level === clamped);
  return pool.length > 0 ? pool : words.filter((word) => word.level === maxLevel);
}
