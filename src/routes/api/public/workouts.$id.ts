import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Exercise, EXERCISE_COLUMNS, toExercise } from "@/lib/api-schemas/exercise";
import {
  SESSION_COLUMNS,
  toWorkoutSet,
  toWorkoutSummary,
  WorkoutSet,
  WorkoutSummary,
} from "@/lib/api-schemas/workout";
import { volumeOf } from "@/lib/workout";

const Detail = WorkoutSummary.extend({
  /** In the order they were logged. */
  sets: z.array(WorkoutSet),
  /** What the chosen routine asks for, in order; empty for a free workout. */
  plan: z.array(
    z.object({ exerciseId: z.uuid(), sets: z.number(), reps: z.string(), restSeconds: z.number() }),
  ),
  /** Every exercise the plan or the sets refer to. */
  exercises: z.array(Exercise),
});

export const Route = createFileRoute("/api/public/workouts/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getWorkout",
        input: z.object({ id: z.uuid() }),
        output: Detail,
        handler: async ({ input, supabase }) => {
          const session = await supabase
            .from("workout_sessions")
            .select(SESSION_COLUMNS)
            .eq("id", input.id)
            .maybeSingle();
          if (session.error) throw session.error;
          if (!session.data) throw apiError(404, "Workout not found");
          const [sets, plan] = await Promise.all([
            // One workout's sets: a few dozen rows.
            supabase
              .from("workout_sets")
              .select("id, exercise_id, reps, weight_kg")
              .eq("session_id", input.id)
              .order("created_at")
              .order("id")
              .limit(500),
            session.data.plan_id
              ? supabase
                  .from("workout_plan_items")
                  .select("exercise_id, position, sets, reps, rest_seconds")
                  .eq("plan_id", session.data.plan_id)
                  .order("position")
              : Promise.resolve({ data: [], error: null }),
          ]);
          if (sets.error) throw sets.error;
          if (plan.error) throw plan.error;
          const ids = [
            ...new Set([
              ...plan.data.map((p) => p.exercise_id),
              ...sets.data.map((s) => s.exercise_id),
            ]),
          ];
          const exercises = ids.length
            ? await supabase.from("exercises").select(EXERCISE_COLUMNS).in("id", ids)
            : { data: [], error: null };
          if (exercises.error) throw exercises.error;
          const mapped = sets.data.map(toWorkoutSet);
          return {
            ...toWorkoutSummary(session.data),
            setCount: mapped.length,
            exerciseCount: new Set(mapped.map((s) => s.exerciseId)).size,
            volumeKg: volumeOf(mapped),
            sets: mapped,
            plan: plan.data.map((p) => ({
              exerciseId: p.exercise_id,
              sets: p.sets,
              reps: p.reps,
              restSeconds: p.rest_seconds,
            })),
            exercises: exercises.data.map(toExercise),
          };
        },
      }),
      apiPatch({
        name: "finishWorkout",
        input: z.object({ id: z.uuid(), finished: z.boolean() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("workout_sessions")
            .update({ finished_at: input.finished ? new Date().toISOString() : null })
            .eq("id", input.id)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Workout not found");
          return { ok: true };
        },
      }),
      apiDelete({
        name: "deleteWorkout",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          // The workout's sets go with it in the same statement.
          const { error } = await supabase.from("workout_sessions").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
