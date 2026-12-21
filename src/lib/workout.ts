// Workout figures. Pure functions: every gym number the app shows comes from here and from the sets a person logged.
import { addDays, weekdayOf } from "@/lib/productivity";

export interface SetRecord {
  reps: number;
  /** Null for a bodyweight set. */
  weightKg: number | null;
}

/** Weight moved: reps times weight for every weighted set. Bodyweight sets add nothing. */
export function volumeOf(sets: SetRecord[]): number {
  const total = sets.reduce((sum, s) => sum + s.reps * (s.weightKg ?? 0), 0);
  return Math.round(total * 10) / 10;
}

/** A heavier weight beats a lighter one; at the same weight more reps win; any weighted set beats a bodyweight set. */
export function isBetterSet(a: SetRecord, b: SetRecord): boolean {
  const wa = a.weightKg ?? 0;
  const wb = b.weightKg ?? 0;
  return wa !== wb ? wa > wb : a.reps > b.reps;
}

export function bestSet<T extends SetRecord>(sets: T[]): T | null {
  let best: T | null = null;
  for (const s of sets) if (!best || isBetterSet(s, best)) best = s;
  return best;
}

/**
 * Estimated one-rep maximum by the Epley formula, weight x (1 + reps / 30). Only for weighted sets of 1 to 10 reps:
 * beyond that the estimate is unreliable, so none is given.
 */
export function estimateOneRepMax(set: SetRecord): number | null {
  if (set.weightKg === null || set.weightKg <= 0 || set.reps < 1 || set.reps > 10) return null;
  if (set.reps === 1) return set.weightKg;
  return Math.round(set.weightKg * (1 + set.reps / 30) * 10) / 10;
}

/** The Monday-to-Sunday week that holds a calendar date. */
export function weekDates(date: string): string[] {
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
