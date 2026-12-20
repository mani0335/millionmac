import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPut } from "@/lib/api-route";
import { HabitLog, LogStatus } from "@/lib/api-schemas/habit";

export const Route = createFileRoute("/api/public/habit-logs")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setHabitLog",
        // status null clears the day's record for that habit (undo).
        input: z.object({
          habitId: z.uuid(),
          date: z.iso.date(),
          status: LogStatus.nullable(),
          value: z.number().min(0).max(1000000).optional(),
          note: z.string().trim().max(300).nullable().optional(),
        }),
        output: z.object({ log: HabitLog.nullable() }),
        handler: async ({ input, supabase }) => {
          if (input.status === null) {
            const { error } = await supabase
              .from("habit_logs")
              .delete()
              .eq("habit_id", input.habitId)
              .eq("log_date", input.date);
            if (error) throw error;
            return { log: null };
          }
          const { data, error } = await supabase
            .from("habit_logs")
            .upsert(
              {
                habit_id: input.habitId,
                log_date: input.date,
                status: input.status,
                value: input.value ?? 0,
                note: input.note ?? null,
              },
              { onConflict: "habit_id,log_date" },
            )
            .select("status, value, note")
            .single();
          if (error) throw error;
          return {
            log: { status: data.status as z.infer<typeof LogStatus>, value: Number(data.value), note: data.note },
          };
        },
      }),
    ),
  },
});
