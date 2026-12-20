import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { Habit, HABIT_COLUMNS, HabitFields, HabitStatus, toHabit, toHabitRow } from "@/lib/api-schemas/habit";

export const Route = createFileRoute("/api/public/habits/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateHabit",
        input: z.object({ id: z.uuid(), ...z.object(HabitFields).partial().shape, status: HabitStatus.optional() }),
        output: Habit,
        handler: async ({ input, supabase }) => {
          const { id, ...rest } = input;
          // Logs are never touched here: past completion records stay as they were recorded.
          const { data, error } = await supabase
            .from("habits")
            .update(withoutUndefined(toHabitRow(rest)))
            .eq("id", id)
            .select(HABIT_COLUMNS)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Habit not found");
          return toHabit(data);
        },
      }),
      apiDelete({
        name: "deleteHabit",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("habits").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
