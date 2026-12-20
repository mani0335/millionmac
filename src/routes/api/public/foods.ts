import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Food, FOOD_COLUMNS, toFood } from "@/lib/api-schemas/nutrition";

export const Route = createFileRoute("/api/public/foods")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFoods",
        output: z.object({ foods: z.array(Food) }),
        handler: async ({ supabase }) => {
          // The library is a fixed reference list of a few dozen foods, well under one page.
          const { data, error } = await supabase
            .from("foods")
            .select(FOOD_COLUMNS)
            .order("sort_order")
            .order("id");
          if (error) throw error;
          return { foods: data.map(toFood) };
        },
      }),
    ),
  },
});
