import { z } from "zod/v4";

import { suitsOf } from "@/lib/meal-plan";
import { intakeOf } from "@/lib/nutrition";

export const Meal = z.enum([
  "breakfast",
  "first_meal",
  "lunch",
  "snack",
  "pre_workout",
  "post_workout",
  "dinner",
  "shift_meal",
]);
export const FoodGroup = z.enum(["protein", "carbs", "fats", "fruit", "vegetables"]);
export const FoodDiet = z.enum(["vegan", "vegetarian", "egg", "non_vegetarian"]);
/** The kind of meal a food is suggested for: first meal of the day, a main meal, a light meal or a snack. */
export const MealKind = z.enum(["first", "main", "light", "snack"]);

const Amounts = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fiber: z.number(),
});

export const Food = z.object({
  id: z.uuid(),
  name: z.string(),
  group: FoodGroup,
  diet: FoodDiet,
  servingLabel: z.string(),
  servingGrams: z.number(),
  /** Amounts in one serving. */
  perServing: Amounts,
  /** Stable key of the food; the phone ships a photo for each key it knows. */
  slug: z.string(),
  /** The kinds of meal this food is suggested for; empty when it is in no suggestion. */
  suits: z.array(MealKind),
});

export const FoodDetail = Food.extend({
  /** Vitamins and minerals in one serving, largest share first is not implied: listed in a fixed order. */
  micros: z.array(z.object({ label: z.string(), amount: z.number(), unit: z.string() })),
  source: z.string(),
  sourceName: z.string().nullable(),
});

export const FoodLogEntry = z.object({
  id: z.uuid(),
  meal: Meal,
  servings: z.number(),
  food: Food,
  /** Amounts for the servings eaten. */
  eaten: Amounts,
});

export const FOOD_COLUMNS =
  "id, name, food_group, diet, serving_label, serving_grams, kcal_100g, protein_100g, carbs_100g, fat_100g, fiber_100g, slug" as const;
export const FOOD_DETAIL_COLUMNS = `${FOOD_COLUMNS}, micros_100g, source, source_name` as const;

export interface FoodRow {
  id: string;
  name: string;
  food_group: string;
  diet: string;
  serving_label: string;
  serving_grams: number;
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  fiber_100g: number | null;
  slug: string;
}

const per100 = (row: FoodRow) => ({
  kcal: Number(row.kcal_100g),
  protein: Number(row.protein_100g),
  carbs: Number(row.carbs_100g),
  fat: Number(row.fat_100g),
  fiber: row.fiber_100g === null ? null : Number(row.fiber_100g),
});

export const eatenOf = (row: FoodRow, servings: number) =>
  intakeOf(per100(row), Number(row.serving_grams), servings);

export const toFood = (row: FoodRow): z.infer<typeof Food> => ({
  id: row.id,
  name: row.name,
  group: row.food_group as z.infer<typeof FoodGroup>,
  diet: row.diet as z.infer<typeof FoodDiet>,
  servingLabel: row.serving_label,
  servingGrams: Number(row.serving_grams),
  perServing: eatenOf(row, 1),
  slug: row.slug,
  suits: suitsOf(row.slug),
});

const MICROS: { key: string; label: string; unit: string }[] = [
  { key: "sugar_g", label: "Sugars", unit: "g" },
  { key: "saturated_fat_g", label: "Saturated fat", unit: "g" },
  { key: "sodium_mg", label: "Sodium", unit: "mg" },
  { key: "calcium_mg", label: "Calcium", unit: "mg" },
  { key: "iron_mg", label: "Iron", unit: "mg" },
  { key: "magnesium_mg", label: "Magnesium", unit: "mg" },
  { key: "potassium_mg", label: "Potassium", unit: "mg" },
  { key: "zinc_mg", label: "Zinc", unit: "mg" },
  { key: "vitamin_a_ug", label: "Vitamin A", unit: "µg" },
  { key: "vitamin_b12_ug", label: "Vitamin B12", unit: "µg" },
  { key: "vitamin_c_mg", label: "Vitamin C", unit: "mg" },
  { key: "vitamin_d_ug", label: "Vitamin D", unit: "µg" },
  { key: "vitamin_k_ug", label: "Vitamin K", unit: "µg" },
  { key: "folate_ug", label: "Folate", unit: "µg" },
];

/** Vitamins and minerals in one serving, from the stored values per 100 g. */
export function microsOf(micros100g: unknown, servingGrams: number) {
  const values =
    micros100g && typeof micros100g === "object" ? (micros100g as Record<string, unknown>) : {};
  return MICROS.flatMap((m) => {
    const per100g = values[m.key];
    if (typeof per100g !== "number") return [];
    const amount = (per100g * servingGrams) / 100;
    const rounded = amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10;
    return rounded > 0 ? [{ label: m.label, amount: rounded, unit: m.unit }] : [];
  });
}
