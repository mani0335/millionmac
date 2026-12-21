import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { eatenOf, FOOD_COLUMNS } from "@/lib/api-schemas/nutrition";
import { sumIntake } from "@/lib/nutrition";
import { addDays } from "@/lib/productivity";

export const Route = createFileRoute("/api/public/nutrition-week")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getNutritionWeek",
        input: z.object({ date: z.iso.date() }),
        output: z.object({
          /** The seven days ending on the date, oldest first. */
          days: z.array(
            z.object({
              date: z.iso.date(),
              calories: z.number(),
              protein: z.number(),
              entries: z.number(),
            }),
          ),
        }),
        handler: async ({ input, supabase, userId }) => {
          const dates = Array.from({ length: 7 }, (_, i) => addDays(input.date, i - 6));
          // One person's food for seven days, read page by page so no day is cut short; each entry goes through the
          // same serving arithmetic as the day view, so both always agree.
          const page = (from: number) =>
            supabase
              .from("food_logs")
              .select(`id, log_date, servings, foods (${FOOD_COLUMNS})`)
              .eq("user_id", userId)
              .gte("log_date", dates[0]!)
              .lte("log_date", dates[6]!)
              .order("id")
              .range(from, from + 999);
          const rows: NonNullable<Awaited<ReturnType<typeof page>>["data"]> = [];
          for (let from = 0; ; from += 1000) {
            const { data, error } = await page(from);
            if (error) throw error;
            rows.push(...data);
            if (data.length < 1000) break;
          }
          return {
            days: dates.map((date) => {
              const eaten = rows
                .filter((r) => r.log_date === date)
                .map((r) => eatenOf(r.foods, Number(r.servings)));
              const total = sumIntake(eaten);
              return {
                date,
                calories: total.calories,
                protein: total.protein,
                entries: eaten.length,
              };
            }),
          };
        },
      }),
    ),
  },
});
