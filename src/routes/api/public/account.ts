import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          // The caller's own habits (their logs cascade), as the caller, so row-level security applies.
          const { error } = await supabase.from("habits").delete().eq("user_id", userId);
          if (error) throw error;
          const food = await supabase.from("food_logs").delete().eq("user_id", userId);
          if (food.error) throw food.error;
          // Workouts take their sets with them.
          const workouts = await supabase.from("workout_sessions").delete().eq("user_id", userId);
          if (workouts.error) throw workouts.error;
          const water = await supabase.from("water_logs").delete().eq("user_id", userId);
          if (water.error) throw water.error;
          // Removing the sign-in itself needs the privileged client, scoped to the verified caller.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (removed.error) throw removed.error;
          return { ok: true };
        },
      }),
    ),
  },
});
