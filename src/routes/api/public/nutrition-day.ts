import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { eatenOf, FOOD_COLUMNS, FoodLogEntry, Meal, toFood } from "@/lib/api-schemas/nutrition";
import {
  estimateTargets,
  isConfirmedAdult,
  missingDetails,
  sumIntake,
  type ActivityLevel,
  type FitnessGoal,
  type Sex,
} from "@/lib/nutrition";

const Targets = z.object({
  calories: z.number(),
  proteinG: z.number(),
  carbsG: z.number(),
  fatG: z.number(),
  fiberG: z.number(),
  waterMl: z.number(),
  restingCalories: z.number(),
  maintenanceCalories: z.number(),
  activityFactor: z.number(),
  adjustmentPercent: z.number(),
  proteinPerKg: z.number(),
});

export const Route = createFileRoute("/api/public/nutrition-day")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getNutritionDay",
        // The phone sends its own calendar date, so the day follows the person and not the server clock.
        input: z.object({ date: z.iso.date() }),
        output: z.object({
          date: z.iso.date(),
          /** Null while body details are missing or the person is under 18. */
          targets: Targets.nullable(),
          missing: z.array(z.enum(["age", "height", "weight", "activity", "goal"])),
          underAge: z.boolean(),
          entries: z.array(FoodLogEntry),
          totals: z.object({
            calories: z.number(),
            protein: z.number(),
            carbs: z.number(),
            fat: z.number(),
            fiber: z.number(),
          }),
          /** Water logged for the day, in millilitres. */
          waterMl: z.number().optional(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const profile = await supabase
            .from("profiles")
            .select("birth_year, sex, height_cm, weight_kg, activity_level, fitness_goal")
            .eq("id", userId)
            .maybeSingle();
          if (profile.error) throw profile.error;
          const p = profile.data;
          const underAge = p?.birth_year != null && !isConfirmedAdult(p.birth_year, input.date);
          const body = {
            age: p?.birth_year ? Number(input.date.slice(0, 4)) - p.birth_year : null,
            sex: (p?.sex ?? null) as Sex | null,
            heightCm: p?.height_cm == null ? null : Number(p.height_cm),
            weightKg: p?.weight_kg == null ? null : Number(p.weight_kg),
            activityLevel: (p?.activity_level ?? null) as ActivityLevel | null,
            fitnessGoal: (p?.fitness_goal ?? null) as FitnessGoal | null,
          };

          // One person's food for one day: far below a page of rows.
          const logs = await supabase
            .from("food_logs")
            .select(`id, meal, servings, foods (${FOOD_COLUMNS})`)
            .eq("user_id", userId)
            .eq("log_date", input.date)
            .order("created_at")
            .order("id");
          if (logs.error) throw logs.error;
          const entries = logs.data.map((row) => {
            const servings = Number(row.servings);
            return {
              id: row.id,
              meal: row.meal as z.infer<typeof Meal>,
              servings,
              food: toFood(row.foods),
              eaten: eatenOf(row.foods, servings),
            };
          });
          // A day's glasses of water: a handful of rows.
          const water = await supabase
            .from("water_logs")
            .select("ml")
            .eq("user_id", userId)
            .eq("log_date", input.date)
            .limit(500);
          if (water.error) throw water.error;
          return {
            waterMl: water.data.reduce((sum, w) => sum + w.ml, 0),
            date: input.date,
            targets: underAge ? null : estimateTargets(body),
            missing: missingDetails(body),
            underAge,
            entries,
            totals: sumIntake(entries.map((e) => e.eaten)),
          };
        },
      }),
    ),
  },
});
