import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import {
  EXERCISE_DETAIL_COLUMNS,
  ExerciseDetail,
  muscleNames,
  toExercise,
} from "@/lib/api-schemas/exercise";

export const Route = createFileRoute("/api/public/exercises/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getExercise",
        input: z.object({ id: z.uuid() }),
        output: ExerciseDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("exercises")
            .select(EXERCISE_DETAIL_COLUMNS)
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Exercise not found");
          return {
            ...toExercise(data),
            secondaryMuscles: muscleNames(data.secondary_muscles),
            summary: data.summary,
            steps: data.steps,
            cues: data.cues,
            mistakes: data.mistakes,
            easier: data.easier,
            harder: data.harder,
          };
        },
      }),
    ),
  },
});
