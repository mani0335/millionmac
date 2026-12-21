import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { estimateOneRepMax } from "@/lib/workout";

const Lift = z.object({ reps: z.number(), weightKg: z.number().nullable() });

export const Route = createFileRoute("/api/public/exercise-progress/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getExerciseProgress",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          /** The person's best set of this exercise so far, or null before the first one. */
          best: Lift.extend({ date: z.iso.date() }).nullable(),
          /** Epley estimate from the best set; null for bodyweight sets and sets above 10 reps. */
          estimatedOneRepMaxKg: z.number().nullable(),
          /** The latest days this exercise was logged, newest first. */
          recent: z.array(z.object({ date: z.iso.date(), sets: z.array(Lift) })),
        }),
        handler: async ({ input, supabase, userId }) => {
          const [best, latest] = await Promise.all([
            // The database picks the best set: heaviest first, then most reps.
            supabase
              .from("workout_sets")
              .select("reps, weight_kg, workout_sessions (log_date)")
              .eq("user_id", userId)
              .eq("exercise_id", input.id)
              .order("weight_kg", { ascending: false, nullsFirst: false })
              .order("reps", { ascending: false })
              .order("id")
              .limit(1),
            supabase
              .from("workout_sets")
              .select("id, reps, weight_kg, created_at, workout_sessions (log_date)")
              .eq("user_id", userId)
              .eq("exercise_id", input.id)
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(60),
          ]);
          if (best.error) throw best.error;
          if (latest.error) throw latest.error;
          const lift = (row: { reps: number; weight_kg: number | null }) => ({
            reps: row.reps,
            weightKg: row.weight_kg === null ? null : Number(row.weight_kg),
          });
          const days = new Map<string, z.infer<typeof Lift>[]>();
          for (const row of [...latest.data].reverse()) {
            const date = row.workout_sessions.log_date;
            days.set(date, [...(days.get(date) ?? []), lift(row)]);
          }
          const top = best.data[0];
          return {
            best: top ? { ...lift(top), date: top.workout_sessions.log_date } : null,
            estimatedOneRepMaxKg: top ? estimateOneRepMax(lift(top)) : null,
            recent: [...days.entries()]
              .sort((a, b) => (a[0] < b[0] ? 1 : -1))
              .slice(0, 5)
              .map(([date, sets]) => ({ date, sets })),
          };
        },
      }),
    ),
  },
});
