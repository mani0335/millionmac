import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Exercise, EXERCISE_COLUMNS, toExercise } from "@/lib/api-schemas/exercise";

export const Route = createFileRoute("/api/public/exercises")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listExercises",
        output: z.object({ exercises: z.array(Exercise) }),
        handler: async ({ supabase }) => {
          // The library is a fixed reference list of a few dozen exercises, well under one page.
          const { data, error } = await supabase
            .from("exercises")
            .select(EXERCISE_COLUMNS)
            .order("sort_order")
            .order("id");
          if (error) throw error;
          return { exercises: data.map(toExercise) };
        },
      }),
    ),
  },
});
