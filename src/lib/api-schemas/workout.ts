import { z } from "zod/v4";

import { Exercise, ExerciseDifficulty } from "@/lib/api-schemas/exercise";

export const WorkoutPlan = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  level: ExerciseDifficulty,
  focus: z.string(),
  minutes: z.number(),
  summary: z.string(),
  exerciseCount: z.number(),
  /** Key of the first exercise, for the routine's picture; null for an empty routine. */
  coverSlug: z.string().nullable(),
});

export const WorkoutPlanItem = z.object({
  exercise: Exercise,
  sets: z.number(),
  /** Ready to show: "10", "30 sec", "8 each leg". */
  reps: z.string(),
  restSeconds: z.number(),
});

export const WorkoutSummary = z.object({
  id: z.uuid(),
  date: z.iso.date(),
  name: z.string(),
  planId: z.uuid().nullable(),
  finished: z.boolean(),
  setCount: z.number(),
  exerciseCount: z.number(),
  /** Kilograms moved: reps times weight over the weighted sets. */
  volumeKg: z.number(),
});

export const WorkoutSet = z.object({
  id: z.uuid(),
  exerciseId: z.uuid(),
  reps: z.number(),
  /** Null for a bodyweight set. */
  weightKg: z.number().nullable(),
});

export const SESSION_COLUMNS = "id, log_date, name, plan_id, finished_at, created_at" as const;

export interface SessionRow {
  id: string;
  log_date: string;
  name: string;
  plan_id: string | null;
  finished_at: string | null;
}

export interface TotalsRow {
  session_id: string | null;
  set_count: number | null;
  exercise_count: number | null;
  volume_kg: number | null;
}

export const toWorkoutSummary = (
  row: SessionRow,
  totals?: TotalsRow,
): z.infer<typeof WorkoutSummary> => ({
  id: row.id,
  date: row.log_date,
  name: row.name,
  planId: row.plan_id,
  finished: row.finished_at !== null,
  setCount: totals?.set_count ?? 0,
  exerciseCount: totals?.exercise_count ?? 0,
  volumeKg: Math.round(Number(totals?.volume_kg ?? 0) * 10) / 10,
});

export const toWorkoutSet = (row: {
  id: string;
  exercise_id: string;
  reps: number;
  weight_kg: number | null;
}): z.infer<typeof WorkoutSet> => ({
  id: row.id,
  exerciseId: row.exercise_id,
  reps: row.reps,
  weightKg: row.weight_kg === null ? null : Number(row.weight_kg),
});
