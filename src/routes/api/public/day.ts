import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Habit, HABIT_COLUMNS, HabitLog, LogStatus, toHabit } from "@/lib/api-schemas/habit";
import { addDays, isScheduled, streaks, summarizeDay, type LogStatus as Status } from "@/lib/productivity";

const HISTORY_DAYS = 90;

export const Route = createFileRoute("/api/public/day")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getDay",
        // The phone sends its own local calendar date, so "today" follows the person's timezone.
        input: z.object({ date: z.iso.date() }),
        output: z.object({
          date: z.iso.date(),
          items: z.array(z.object({ habit: Habit, log: HabitLog.nullable() })),
          summary: z.object({
            scheduled: z.number(),
            completed: z.number(),
            inProgress: z.number(),
            skipped: z.number(),
            pending: z.number(),
            percent: z.number().nullable(),
          }),
          streak: z.object({ current: z.number(), longest: z.number() }),
          week: z.array(z.object({ date: z.iso.date(), percent: z.number().nullable() })),
          habitCount: z.number(),
        }),
        handler: async ({ input, supabase }) => {
          const { date } = input;
          const from = addDays(date, -(HISTORY_DAYS - 1));
          const habitsRes = await supabase
            .from("habits")
            .select(HABIT_COLUMNS)
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(500);
          if (habitsRes.error) throw habitsRes.error;
          const habits = habitsRes.data.map(toHabit);

          // Page through the window: one response is capped at 1,000 rows.
          const logs: { habit_id: string; log_date: string; status: string; value: number; note: string | null }[] = [];
          for (let offset = 0; ; ) {
            const { data, error } = await supabase
              .from("habit_logs")
              .select("id, habit_id, log_date, status, value, note")
              .gte("log_date", from)
              .lte("log_date", date)
              .order("id", { ascending: true })
              .range(offset, offset + 999);
            if (error) throw error;
            logs.push(...data);
            if (data.length === 0) break;
            offset += data.length;
            if (data.length < 1000) break;
          }
          const byDay = new Map<string, Map<string, (typeof logs)[number]>>();
          for (const log of logs) {
            if (!byDay.has(log.log_date)) byDay.set(log.log_date, new Map());
            byDay.get(log.log_date)!.set(log.habit_id, log);
          }

          const summaries = [];
          for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
            const day = addDays(date, -i);
            const dayLogs = byDay.get(day);
            const statuses = habits
              .filter((h) => isScheduled(h, day))
              .map((h) => (dayLogs?.get(h.id)?.status as Status | undefined) ?? null);
            summaries.push({ date: day, ...summarizeDay(statuses) });
          }

          const todayLogs = byDay.get(date);
          const items = habits
            .filter((h) => isScheduled(h, date))
            .map((habit) => {
              const log = todayLogs?.get(habit.id);
              return {
                habit,
                log: log
                  ? { status: log.status as z.infer<typeof LogStatus>, value: Number(log.value), note: log.note }
                  : null,
              };
            });
          const today = summaries[summaries.length - 1]!;
          return {
            date,
            items,
            summary: {
              scheduled: today.scheduled,
              completed: today.completed,
              inProgress: today.inProgress,
              skipped: today.skipped,
              pending: today.pending,
              percent: today.percent,
            },
            streak: streaks(summaries),
            week: summaries.slice(-7).map((s) => ({ date: s.date, percent: s.percent })),
            habitCount: habits.filter((h) => h.status !== "archived").length,
          };
        },
      }),
    ),
  },
});
