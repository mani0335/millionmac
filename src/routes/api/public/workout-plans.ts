import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ExerciseDifficulty } from "@/lib/api-schemas/exercise";
import { WorkoutPlan } from "@/lib/api-schemas/workout";

export const Route = createFileRoute("/api/public/workout-plans")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWorkoutPlans",
        output: z.object({ plans: z.array(WorkoutPlan) }),
        handler: async ({ supabase }) => {
          // A fixed reference list of a handful of routines, each with a few exercises.
          const { data, error } = await supabase
            .from("workout_plans")
            .select(
              "id, slug, name, level, focus, minutes, summary, workout_plan_items (position, exercises (slug))",
            )
            .order("sort_order")
            .order("id");
          if (error) throw error;
          return {
            plans: data.map((p) => ({
              id: p.id,
              slug: p.slug,
              name: p.name,
              level: p.level as z.infer<typeof ExerciseDifficulty>,
              focus: p.focus,
              minutes: p.minutes,
              summary: p.summary,
              exerciseCount: p.workout_plan_items.length,
              coverSlug:
                [...p.workout_plan_items].sort((a, b) => a.position - b.position)[0]?.exercises
                  .slug ?? null,
            })),
          };
        },
      }),
    ),
  },
});
