import type { SrsCard } from "../shared/types.ts";

export function todayIso(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createCard(id: string, today = todayIso()): SrsCard {
  return {
    id,
    ease: 2.5,
    interval: 0,
    repetitions: 0,
    due: today,
    lapses: 0,
    lastQuality: 0,
  };
}

export function qualityFromAnswer(correct: boolean, usedHint: boolean): number {
  if (!correct) return 1;
  if (usedHint) return 3;
  return 5;
}

export function reviewCard(card: SrsCard, quality: number, today = todayIso()): SrsCard {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { ease, interval, repetitions, lapses } = card;

  if (q < 3) {
    repetitions = 0;
    interval = 1;
    lapses += 1;
  } else {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    repetitions += 1;
  }

  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  return {
    ...card,
    ease: Number(ease.toFixed(2)),
    interval,
    repetitions,
    lapses,
    lastQuality: q,
    due: addDays(today, interval),
  };
}

export function isDue(card: SrsCard, today = todayIso()): boolean {
  return card.due <= today;
}

export function dueCards(cards: Record<string, SrsCard>, today = todayIso()): SrsCard[] {
  return Object.values(cards)
    .filter((card) => isDue(card, today))
    .sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
}

export function masteryPercent(card: SrsCard | undefined): number {
  if (!card) return 0;
  const repetitionScore = Math.min(card.repetitions, 5) / 5;
  const easeScore = Math.min(Math.max(card.ease - 1.3, 0) / 1.7, 1);
  const lapsePenalty = Math.min(card.lapses, 5) / 10;
  return Math.round(Math.max(0, repetitionScore * 70 + easeScore * 30 - lapsePenalty * 20));
}
