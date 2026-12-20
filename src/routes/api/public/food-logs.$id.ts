import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { eatenOf, FOOD_COLUMNS, FoodLogEntry, Meal, toFood } from "@/lib/api-schemas/nutrition";

export const Route = createFileRoute("/api/public/food-logs/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateFoodLog",
        input: z.object({
          id: z.uuid(),
          servings: z.number().positive().max(50).optional(),
          meal: Meal.optional(),
        }),
        output: FoodLogEntry,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("food_logs")
            .update(withoutUndefined({ servings: input.servings, meal: input.meal }))
            .eq("id", input.id)
            .select(`id, meal, servings, foods (${FOOD_COLUMNS})`)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Entry not found");
          const servings = Number(data.servings);
          return {
            id: data.id,
            meal: data.meal as z.infer<typeof Meal>,
            servings,
            food: toFood(data.foods),
            eaten: eatenOf(data.foods, servings),
          };
        },
      }),
      apiDelete({
        name: "deleteFoodLog",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("food_logs").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
