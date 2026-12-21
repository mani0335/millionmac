import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { EXERCISE_COLUMNS, ExerciseDifficulty, toExercise } from "@/lib/api-schemas/exercise";
import { WorkoutPlan, WorkoutPlanItem } from "@/lib/api-schemas/workout";

export const Route = createFileRoute("/api/public/workout-plans/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getWorkoutPlan",
        input: z.object({ id: z.uuid() }),
        output: WorkoutPlan.extend({ items: z.array(WorkoutPlanItem) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("workout_plans")
            .select(
              `id, slug, name, level, focus, minutes, summary, workout_plan_items (position, sets, reps, rest_seconds, exercises (${EXERCISE_COLUMNS}))`,
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Workout not found");
          const items = [...data.workout_plan_items].sort((a, b) => a.position - b.position);
          return {
            id: data.id,
            slug: data.slug,
            name: data.name,
            level: data.level as z.infer<typeof ExerciseDifficulty>,
            focus: data.focus,
            minutes: data.minutes,
            summary: data.summary,
            exerciseCount: items.length,
            coverSlug: items[0]?.exercises.slug ?? null,
            items: items.map((i) => ({
              exercise: toExercise(i.exercises),
              sets: i.sets,
              reps: i.reps,
              restSeconds: i.rest_seconds,
            })),
          };
        },
      }),
    ),
  },
});
