import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { TimeOfDay } from "@/lib/api-schemas/habit";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Profile = z.object({
  fullName: z.string().nullable(),
  timezone: z.string(),
  wakeTime: z.string().nullable(),
  sleepTime: z.string().nullable(),
  focusAreas: z.array(z.string()),
  peakTime: TimeOfDay.nullable(),
  // Null until the person finishes or skips the welcome setup.
  onboardedAt: z.iso.datetime({ offset: true }).nullable(),
});
const COLUMNS = "full_name, timezone, wake_time, sleep_time, focus_areas, peak_time, onboarded_at" as const;
const toProfile = (row: {
  full_name: string | null;
  timezone: string;
  wake_time: string | null;
  sleep_time: string | null;
  focus_areas: string[];
  peak_time: string | null;
  onboarded_at: string | null;
}) => ({
  fullName: row.full_name,
  timezone: row.timezone,
  wakeTime: row.wake_time ? row.wake_time.slice(0, 5) : null,
  sleepTime: row.sleep_time ? row.sleep_time.slice(0, 5) : null,
  focusAreas: row.focus_areas,
  peakTime: row.peak_time as z.infer<typeof TimeOfDay> | null,
  onboardedAt: row.onboarded_at ? new Date(row.onboarded_at).toISOString() : null,
});

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.from("profiles").select(COLUMNS).eq("id", userId).maybeSingle();
          if (error) throw error;
          if (data) {
            if (data.onboarded_at) return toProfile(data);
            // Someone who already has habits (for example from an older app version) is never asked to set up.
            const habits = await supabase.from("habits").select("id", { count: "exact", head: true }).eq("user_id", userId);
            if (habits.error) throw habits.error;
            if (!habits.count) return toProfile(data);
            const marked = await supabase
              .from("profiles")
              .update({ onboarded_at: new Date().toISOString() })
              .eq("id", userId)
              .select(COLUMNS)
              .single();
            if (marked.error) throw marked.error;
            return toProfile(marked.data);
          }
          const created = await supabase.from("profiles").insert({ id: userId }).select(COLUMNS).single();
          if (created.error) throw created.error;
          return toProfile(created.data);
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({
          fullName: z.string().trim().max(80).nullable().optional(),
          timezone: z.string().trim().min(1).max(64).optional(),
          wakeTime: Time.nullable().optional(),
          sleepTime: Time.nullable().optional(),
          focusAreas: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
          peakTime: TimeOfDay.nullable().optional(),
          // Marks the welcome setup as finished; it cannot be undone from the phone.
          onboarded: z.literal(true).optional(),
        }),
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .upsert(
              {
                id: userId,
                ...withoutUndefined({
                  full_name: input.fullName,
                  timezone: input.timezone,
                  wake_time: input.wakeTime,
                  sleep_time: input.sleepTime,
                  focus_areas: input.focusAreas,
                  peak_time: input.peakTime,
                  onboarded_at: input.onboarded ? new Date().toISOString() : undefined,
                }),
              },
              { onConflict: "id" },
            )
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return toProfile(data);
        },
      }),
    ),
  },
});
