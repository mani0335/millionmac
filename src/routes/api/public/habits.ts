import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost, withoutUndefined } from "@/lib/api-route";
import { Habit, HABIT_COLUMNS, HabitFields, toHabit, toHabitRow } from "@/lib/api-schemas/habit";

export const Route = createFileRoute("/api/public/habits")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listHabits",
        output: z.object({ habits: z.array(Habit) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("habits")
            .select(HABIT_COLUMNS)
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(500);
          if (error) throw error;
          return { habits: data.map(toHabit) };
        },
      }),
      apiPost({
        name: "createHabit",
        input: z.object({ ...HabitFields, startDate: z.iso.date() }),
        output: Habit,
        handler: async ({ input, supabase }) => {
          const { startDate, ...rest } = input;
          const row = toHabitRow(rest);
          const { data, error } = await supabase
            .from("habits")
            .insert({ ...withoutUndefined(row), name: rest.name, start_date: startDate })
            .select(HABIT_COLUMNS)
            .single();
          if (error) throw error;
          return toHabit(data);
        },
      }),
    ),
  },
});
