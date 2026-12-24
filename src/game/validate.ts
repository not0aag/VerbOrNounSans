import type { LexiconEntry, LexiconFile, WordType } from "../shared/types.js";

const WORD_TYPES: WordType[] = ["noun", "verb"];

export interface ValidationIssue {
  path: string;
  message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): value is string {
  if (typeof value !== "string" || value.trim() === "") {
    issues.push({ path, message: "expected a non-empty string" });
    return false;
  }
  return true;
}

export function validateLexicon(data: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!isRecord(data)) {
    return [{ path: "$", message: "lexicon must be an object" }];
  }

  if (data.language !== "sa") {
    issues.push({ path: "language", message: "language must be 'sa'" });
  }
  if (!Array.isArray(data.words)) {
    issues.push({ path: "words", message: "words must be an array" });
    return issues;
  }
  if (!Array.isArray(data.levels)) {
    issues.push({ path: "levels", message: "levels must be an array" });
  }

  const ids = new Set<string>();
  const words = data.words as unknown[];
  words.forEach((entry, index) => {
    const path = `words[${index}]`;
    if (!isRecord(entry)) {
      issues.push({ path, message: "entry must be an object" });
      return;
    }
    requireString(entry.id, `${path}.id`, issues);
    requireString(entry.word, `${path}.word`, issues);
    requireString(entry.iast, `${path}.iast`, issues);
    requireString(entry.english, `${path}.english`, issues);
    requireString(entry.explanation, `${path}.explanation`, issues);
    requireString(entry.grammarNote, `${path}.grammarNote`, issues);
    requireString(entry.image, `${path}.image`, issues);
    if (!WORD_TYPES.includes(entry.type as WordType)) {
      issues.push({ path: `${path}.type`, message: "type must be noun or verb" });
    }
    if (typeof entry.level !== "number" || entry.level < 1) {
      issues.push({ path: `${path}.level`, message: "level must be a positive number" });
    }
    if (!isRecord(entry.example)) {
      issues.push({ path: `${path}.example`, message: "example sentence is required" });
    } else {
      requireString(entry.example.sanskrit, `${path}.example.sanskrit`, issues);
      requireString(entry.example.iast, `${path}.example.iast`, issues);
      requireString(entry.example.english, `${path}.example.english`, issues);
    }
    if (typeof entry.id === "string") {
      if (ids.has(entry.id)) {
        issues.push({ path: `${path}.id`, message: `duplicate id ${entry.id}` });
      }
      ids.add(entry.id);
    }
    if (entry.type === "noun" && !["m", "f", "n"].includes(String(entry.gender))) {
      issues.push({ path: `${path}.gender`, message: "nouns require gender m, f, or n" });
    }
    if (entry.type === "verb") {
      requireString(entry.dhatu, `${path}.dhatu`, issues);
      requireString(entry.dhatuIast, `${path}.dhatuIast`, issues);
    }
  });

  if (words.length < 150) {
    issues.push({ path: "words", message: "lexicon must contain at least 150 words" });
  }

  const byLevel = new Map<number, { noun: number; verb: number }>();
  for (const entry of words) {
    if (!isRecord(entry) || typeof entry.level !== "number") continue;
    const bucket = byLevel.get(entry.level) ?? { noun: 0, verb: 0 };
    if (entry.type === "noun") bucket.noun += 1;
    if (entry.type === "verb") bucket.verb += 1;
    byLevel.set(entry.level, bucket);
  }
  for (const [level, counts] of byLevel) {
    const total = counts.noun + counts.verb;
    if (total === 0) continue;
    const ratio = counts.noun / total;
    if (ratio < 0.4 || ratio > 0.6) {
      issues.push({
        path: `levels[${level}]`,
        message: `level ${level} is unbalanced (${counts.noun} nouns / ${counts.verb} verbs)`,
      });
    }
  }

  return issues;
}

export function assertLexicon(data: unknown): asserts data is LexiconFile {
  const issues = validateLexicon(data);
  if (issues.length > 0) {
    const summary = issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
    throw new Error(`Invalid lexicon: ${summary}`);
  }
}

export function wordsForLevel(words: LexiconEntry[], level: number): LexiconEntry[] {
  return words.filter((word) => word.level === level);
}
