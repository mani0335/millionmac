import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { Meal } from "@/lib/api-schemas/nutrition";

export const FoodLogBatch = z.object({
  date: z.iso.date(),
  meal: Meal,
  items: z
    .array(
      z.object({
        id: z.uuid(),
        foodId: z.uuid(),
        servings: z.number().positive().max(50),
      }),
    )
    .min(1)
    .max(20)
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      "Entry IDs must be unique",
    ),
});

/** One SQL statement: no partial meals. Stable entry IDs make a lost-response retry safe. */
export async function saveFoodLogBatch(
  supabase: SupabaseClient<Database>,
  input: z.infer<typeof FoodLogBatch>,
) {
  const { error } = await supabase.from("food_logs").upsert(
    input.items.map((item) => ({
      id: item.id,
      food_id: item.foodId,
      servings: item.servings,
      log_date: input.date,
      meal: input.meal,
    })),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw error;
  return { ids: input.items.map((item) => item.id) };
}
