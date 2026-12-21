import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/water")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addWater",
        // The phone chooses the id, so sending the same request again after a lost answer adds nothing new.
        input: z.object({
          id: z.uuid(),
          date: z.iso.date(),
          ml: z.number().int().min(1).max(2000),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase
            .from("water_logs")
            .upsert(
              { id: input.id, log_date: input.date, ml: input.ml },
              { onConflict: "id", ignoreDuplicates: true },
            );
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
