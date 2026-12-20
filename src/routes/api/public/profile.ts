import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Profile = z.object({
  fullName: z.string().nullable(),
  timezone: z.string(),
  wakeTime: z.string().nullable(),
  sleepTime: z.string().nullable(),
});
const COLUMNS = "full_name, timezone, wake_time, sleep_time" as const;
const toProfile = (row: {
  full_name: string | null;
  timezone: string;
  wake_time: string | null;
  sleep_time: string | null;
}) => ({
  fullName: row.full_name,
  timezone: row.timezone,
  wakeTime: row.wake_time ? row.wake_time.slice(0, 5) : null,
  sleepTime: row.sleep_time ? row.sleep_time.slice(0, 5) : null,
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
          if (data) return toProfile(data);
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
