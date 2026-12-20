import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { eatenOf, FOOD_COLUMNS, FoodLogEntry, Meal, toFood } from "@/lib/api-schemas/nutrition";

export const Route = createFileRoute("/api/public/food-logs")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addFoodLog",
        input: z.object({
          date: z.iso.date(),
          meal: Meal,
          foodId: z.uuid(),
          servings: z.number().positive().max(50),
        }),
        output: FoodLogEntry,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("food_logs")
            .insert({
              log_date: input.date,
              meal: input.meal,
              food_id: input.foodId,
              servings: input.servings,
            })
            .select(`id, meal, servings, foods (${FOOD_COLUMNS})`)
            .single();
          if (error) throw error;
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
    ),
  },
});
