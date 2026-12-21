import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { SESSION_COLUMNS, toWorkoutSummary, WorkoutSummary } from "@/lib/api-schemas/workout";
import { weekDates } from "@/lib/workout";

const PAGE = 10;

export const Route = createFileRoute("/api/public/workouts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWorkouts",
        // The phone sends its own calendar date, so "this week" follows the person and not the server clock.
        input: z.object({
          date: z.iso.date(),
          offset: z.number().int().min(0).max(100000).optional(),
        }),
        output: z.object({
          /** Monday to Sunday of the week that holds the date. */
          week: z.object({
            days: z.array(z.object({ date: z.iso.date(), workouts: z.number() })),
            workouts: z.number(),
            sets: z.number(),
            volumeKg: z.number(),
          }),
          /** Newest first, one page from the offset. */
          workouts: z.array(WorkoutSummary),
          /** Offset of the next page, or null when this was the last. */
          nextOffset: z.number().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          const dates = weekDates(input.date);
          const [page, week] = await Promise.all([
            supabase
              .from("workout_sessions")
              .select(SESSION_COLUMNS)
              .eq("user_id", userId)
              .order("log_date", { ascending: false })
              .order("created_at", { ascending: false })
              .order("id", { ascending: false })
              .range(offset, offset + PAGE),
            supabase
              .from("workout_sessions")
              .select("id, log_date")
              .eq("user_id", userId)
              .gte("log_date", dates[0]!)
              .lte("log_date", dates[6]!)
              .order("id")
              .limit(200),
          ]);
          if (page.error) throw page.error;
          if (week.error) throw week.error;
          const rows = page.data.slice(0, PAGE);
          const ids = [...new Set([...rows.map((r) => r.id), ...week.data.map((r) => r.id)])];
          // Sets are counted and summed in the database, one row per workout.
          const totals = ids.length
            ? await supabase
                .from("workout_session_totals")
                .select("session_id, set_count, exercise_count, volume_kg")
                .in("session_id", ids)
            : { data: [], error: null };
          if (totals.error) throw totals.error;
          const bySession = new Map(totals.data.map((t) => [t.session_id, t]));
          const weekTotals = week.data.map((r) => bySession.get(r.id));
          return {
            week: {
              days: dates.map((d) => ({
                date: d,
                workouts: week.data.filter((r) => r.log_date === d).length,
              })),
              workouts: week.data.length,
              sets: weekTotals.reduce((n, t) => n + (t?.set_count ?? 0), 0),
              volumeKg:
                Math.round(weekTotals.reduce((n, t) => n + Number(t?.volume_kg ?? 0), 0) * 10) / 10,
            },
            workouts: rows.map((r) => toWorkoutSummary(r, bySession.get(r.id))),
            nextOffset: page.data.length > PAGE ? offset + rows.length : null,
          };
        },
      }),
      apiPost({
        name: "createWorkout",
        // The phone chooses the id, so sending the same request again after a lost answer creates nothing new.
        input: z.object({
          id: z.uuid(),
          date: z.iso.date(),
          name: z.string().trim().min(1).max(80),
          planId: z.uuid().optional(),
        }),
        output: WorkoutSummary,
        handler: async ({ input, supabase }) => {
          const saved = await supabase
            .from("workout_sessions")
            .upsert(
              {
                id: input.id,
                log_date: input.date,
                name: input.name,
                plan_id: input.planId ?? null,
              },
              { onConflict: "id", ignoreDuplicates: true },
            );
          if (saved.error) throw saved.error;
          const { data, error } = await supabase
            .from("workout_sessions")
            .select(SESSION_COLUMNS)
            .eq("id", input.id)
            .single();
          if (error) throw error;
          return toWorkoutSummary(data);
        },
      }),
    ),
  },
});
