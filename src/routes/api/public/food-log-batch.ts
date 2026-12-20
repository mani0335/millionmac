import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";
import { FoodLogBatch, saveFoodLogBatch } from "@/lib/food-log-batch.server";

export const Route = createFileRoute("/api/public/food-log-batch")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addFoodLogs",
        input: FoodLogBatch,
        output: z.object({ ids: z.array(z.uuid()) }),
        handler: ({ input, supabase }) => saveFoodLogBatch(supabase, input),
      }),
      apiDelete({
        name: "deleteFoodLogs",
        input: z.object({ ids: z.array(z.uuid()).min(1).max(20) }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("food_logs").delete().in("id", input.ids);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
