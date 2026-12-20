import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { FOOD_DETAIL_COLUMNS, FoodDetail, microsOf, toFood } from "@/lib/api-schemas/nutrition";

export const Route = createFileRoute("/api/public/foods/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFood",
        input: z.object({ id: z.uuid() }),
        output: FoodDetail,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("foods")
            .select(FOOD_DETAIL_COLUMNS)
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Food not found");
          return {
            ...toFood(data),
            micros: microsOf(data.micros_100g, Number(data.serving_grams)),
            source: data.source,
            sourceName: data.source_name,
          };
        },
      }),
    ),
  },
});
