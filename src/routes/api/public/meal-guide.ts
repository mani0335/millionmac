import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import {
  eatenOf,
  Food,
  FOOD_COLUMNS,
  Meal,
  MealKind,
  toFood,
  type FoodRow,
} from "@/lib/api-schemas/nutrition";
import { fitsDiet, MEAL_IDEAS, planDay, scaleServings } from "@/lib/meal-plan";
import {
  estimateTargets,
  isConfirmedAdult,
  sumIntake,
  type ActivityLevel,
  type FitnessGoal,
  type Sex,
} from "@/lib/nutrition";

const Idea = z.object({
  key: z.string(),
  name: z.string(),
  calories: z.number(),
  protein: z.number(),
  items: z.array(z.object({ food: Food, servings: z.number(), calories: z.number() })),
});

export const Route = createFileRoute("/api/public/meal-guide")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMealGuide",
        // The phone sends its own calendar date, as for the nutrition day.
        input: z.object({ date: z.iso.date() }),
        output: z.object({
          pattern: z.enum(["night", "rotating", "work", "study", "home"]),
          /** Null until the person chooses a lifestyle; the plan then follows an ordinary day. */
          lifestyle: z.string().nullable(),
          wakeTime: z.string(),
          sleepTime: z.string(),
          /** True when wake or sleep time is not set and typical times were used instead. */
          timesAssumed: z.boolean(),
          /** Null while body details are missing; meals then show their starting amounts. */
          dailyCalories: z.number().nullable(),
          slots: z.array(
            z.object({
              key: z.string(),
              label: z.string(),
              meal: Meal,
              kind: MealKind,
              time: z.string(),
              targetCalories: z.number().nullable(),
              tip: z.string(),
              ideas: z.array(Idea),
            }),
          ),
        }),
        handler: async ({ input, supabase, userId }) => {
          const profile = await supabase
            .from("profiles")
            .select(
              "lifestyle, wake_time, sleep_time, diet_preference, birth_year, sex, height_cm, weight_kg, activity_level, fitness_goal",
            )
            .eq("id", userId)
            .maybeSingle();
          if (profile.error) throw profile.error;
          const p = profile.data;
          const adult = p?.birth_year != null && isConfirmedAdult(p.birth_year, input.date);
          const targets = adult
            ? estimateTargets({
                age: p?.birth_year ? Number(input.date.slice(0, 4)) - p.birth_year : null,
                sex: (p?.sex ?? null) as Sex | null,
                heightCm: p?.height_cm == null ? null : Number(p.height_cm),
                weightKg: p?.weight_kg == null ? null : Number(p.weight_kg),
                activityLevel: (p?.activity_level ?? null) as ActivityLevel | null,
                fitnessGoal: (p?.fitness_goal ?? null) as FitnessGoal | null,
              })
            : null;

          // The library is a fixed reference list of a few dozen foods, well under one page.
          const foods = await supabase
            .from("foods")
            .select(FOOD_COLUMNS)
            .order("sort_order")
            .order("id");
          if (foods.error) throw foods.error;
          const bySlug = new Map<string, FoodRow>(foods.data.map((f) => [f.slug, f]));
          const diet = p?.diet_preference ?? null;

          const plan = planDay(
            p?.lifestyle ?? null,
            p?.wake_time ? p.wake_time.slice(0, 5) : null,
            p?.sleep_time ? p.sleep_time.slice(0, 5) : null,
            targets?.calories ?? null,
          );

          const slots = plan.slots.map((slot) => {
            const ideas = MEAL_IDEAS.filter((idea) => idea.kind === slot.kind).flatMap((idea) => {
              const rows = idea.items.map((item) => ({
                row: bySlug.get(item.slug),
                servings: item.servings,
              }));
              // A meal is offered only when every food in it is in the library and fits the person's diet.
              if (!rows.every((r) => r.row && fitsDiet(r.row.diet, diet))) return [];
              const known = rows as { row: FoodRow; servings: number }[];
              const base = sumIntake(known.map((r) => eatenOf(r.row, r.servings))).calories;
              const items = known.map((r) => {
                const servings = scaleServings(r.servings, base, slot.targetCalories);
                return { food: toFood(r.row), servings, eaten: eatenOf(r.row, servings) };
              });
              const total = sumIntake(items.map((i) => i.eaten));
              return [
                {
                  key: idea.key,
                  name: idea.name,
                  calories: total.calories,
                  protein: total.protein,
                  items: items.map((i) => ({
                    food: i.food,
                    servings: i.servings,
                    calories: i.eaten.calories,
                  })),
                },
              ];
            });
            return {
              key: slot.key,
              label: slot.label,
              meal: slot.meal,
              kind: slot.kind,
              time: slot.time,
              targetCalories: slot.targetCalories,
              tip: slot.tip,
              ideas: ideas.slice(0, 3),
            };
          });

          return {
            pattern: plan.pattern,
            lifestyle: p?.lifestyle ?? null,
            wakeTime: plan.wakeTime,
            sleepTime: plan.sleepTime,
            timesAssumed: plan.timesAssumed,
            dailyCalories: targets?.calories ?? null,
            slots,
          };
        },
      }),
    ),
  },
});
