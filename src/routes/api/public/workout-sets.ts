import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { toWorkoutSet, WorkoutSet } from "@/lib/api-schemas/workout";

export const Route = createFileRoute("/api/public/workout-sets")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addWorkoutSet",
        // The phone chooses the id, so sending the same request again after a lost answer adds nothing new.
        input: z.object({
          id: z.uuid(),
          workoutId: z.uuid(),
          exerciseId: z.uuid(),
          reps: z.number().int().min(1).max(1000),
          weightKg: z.number().positive().max(1000).nullable(),
        }),
        output: WorkoutSet,
        handler: async ({ input, supabase }) => {
          const saved = await supabase.from("workout_sets").upsert(
            {
              id: input.id,
              session_id: input.workoutId,
              exercise_id: input.exerciseId,
              reps: input.reps,
              weight_kg: input.weightKg,
            },
            { onConflict: "id", ignoreDuplicates: true },
          );
          if (saved.error) throw saved.error;
          const { data, error } = await supabase
            .from("workout_sets")
            .select("id, exercise_id, reps, weight_kg")
            .eq("id", input.id)
            .single();
          if (error) throw error;
          return toWorkoutSet(data);
        },
      }),
    ),
  },
});
