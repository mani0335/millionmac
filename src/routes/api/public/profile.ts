import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { TimeOfDay } from "@/lib/api-schemas/habit";

const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Lifestyle = z.enum([
  "corporate",
  "night_shift",
  "day_shift",
  "rotational_shift",
  "work_from_home",
  "college_student",
  "engineering_student",
  "exam_student",
  "freelancer",
  "self_employed",
  "other",
]);
const Sex = z.enum(["female", "male"]);
const ActivityLevel = z.enum(["sedentary", "light", "moderate", "active", "very_active"]);
const FitnessGoal = z.enum(["lose", "maintain", "muscle", "gain", "general"]);
const DietPreference = z.enum(["vegetarian", "vegan", "non_vegetarian", "mixed"]);

const Profile = z.object({
  fullName: z.string().nullable(),
  timezone: z.string(),
  wakeTime: z.string().nullable(),
  sleepTime: z.string().nullable(),
  focusAreas: z.array(z.string()),
  peakTime: TimeOfDay.nullable(),
  // Null until the person finishes or skips the welcome setup.
  onboardedAt: z.iso.datetime({ offset: true }).nullable(),
  lifestyle: Lifestyle.nullable(),
  /** Whole years, worked out from the stored birth year. */
  age: z.number().nullable(),
  sex: Sex.nullable(),
  heightCm: z.number().nullable(),
  weightKg: z.number().nullable(),
  targetWeightKg: z.number().nullable(),
  activityLevel: ActivityLevel.nullable(),
  fitnessGoal: FitnessGoal.nullable(),
  dietPreference: DietPreference.nullable(),
  allergies: z.string().nullable(),
});
const num = (v: number | null) => (v === null ? null : Number(v));
const COLUMNS =
  "full_name, timezone, wake_time, sleep_time, focus_areas, peak_time, onboarded_at, lifestyle, birth_year, sex, height_cm, weight_kg, target_weight_kg, activity_level, fitness_goal, diet_preference, allergies" as const;
const toProfile = (row: {
  full_name: string | null;
  timezone: string;
  wake_time: string | null;
  sleep_time: string | null;
  focus_areas: string[];
  peak_time: string | null;
  onboarded_at: string | null;
  lifestyle: string | null;
  birth_year: number | null;
  sex: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  target_weight_kg: number | null;
  activity_level: string | null;
  fitness_goal: string | null;
  diet_preference: string | null;
  allergies: string | null;
}) => ({
  fullName: row.full_name,
  timezone: row.timezone,
  wakeTime: row.wake_time ? row.wake_time.slice(0, 5) : null,
  sleepTime: row.sleep_time ? row.sleep_time.slice(0, 5) : null,
  focusAreas: row.focus_areas,
  peakTime: row.peak_time as z.infer<typeof TimeOfDay> | null,
  onboardedAt: row.onboarded_at ? new Date(row.onboarded_at).toISOString() : null,
  lifestyle: row.lifestyle as z.infer<typeof Lifestyle> | null,
  age: row.birth_year === null ? null : new Date().getUTCFullYear() - row.birth_year,
  sex: row.sex as z.infer<typeof Sex> | null,
  heightCm: num(row.height_cm),
  weightKg: num(row.weight_kg),
  targetWeightKg: num(row.target_weight_kg),
  activityLevel: row.activity_level as z.infer<typeof ActivityLevel> | null,
  fitnessGoal: row.fitness_goal as z.infer<typeof FitnessGoal> | null,
  dietPreference: row.diet_preference as z.infer<typeof DietPreference> | null,
  allergies: row.allergies,
});

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select(COLUMNS)
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          if (data) {
            if (data.onboarded_at) return toProfile(data);
            // Someone who already has habits (for example from an older app version) is never asked to set up.
            const habits = await supabase
              .from("habits")
              .select("id", { count: "exact", head: true })
              .eq("user_id", userId);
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
          const created = await supabase
            .from("profiles")
            .insert({ id: userId })
            .select(COLUMNS)
            .single();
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
          lifestyle: Lifestyle.nullable().optional(),
          age: z.number().int().min(13).max(100).nullable().optional(),
          sex: Sex.nullable().optional(),
          heightCm: z.number().min(90).max(250).nullable().optional(),
          weightKg: z.number().min(25).max(350).nullable().optional(),
          targetWeightKg: z.number().min(25).max(350).nullable().optional(),
          activityLevel: ActivityLevel.nullable().optional(),
          fitnessGoal: FitnessGoal.nullable().optional(),
          dietPreference: DietPreference.nullable().optional(),
          allergies: z.string().trim().max(300).nullable().optional(),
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
                  lifestyle: input.lifestyle,
                  birth_year:
                    input.age === undefined
                      ? undefined
                      : input.age === null
                        ? null
                        : new Date().getUTCFullYear() - input.age,
                  sex: input.sex,
                  height_cm: input.heightCm,
                  weight_kg: input.weightKg,
                  target_weight_kg: input.targetWeightKg,
                  activity_level: input.activityLevel,
                  fitness_goal: input.fitnessGoal,
                  diet_preference: input.dietPreference,
                  allergies: input.allergies,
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
