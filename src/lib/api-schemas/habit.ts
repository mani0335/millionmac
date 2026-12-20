import { z } from "zod/v4";

export const TrackingType = z.enum(["check", "number", "duration"]);
export const ScheduleType = z.enum(["daily", "weekdays", "weekends", "custom"]);
export const TimeOfDay = z.enum(["morning", "afternoon", "evening", "night"]);
export const HabitStatus = z.enum(["active", "paused", "archived"]);
export const HabitColor = z.enum(["blue", "cyan", "violet", "green", "orange", "pink"]);
export const LogStatus = z.enum(["completed", "in_progress", "skipped"]);

export const Habit = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  color: HabitColor,
  trackingType: TrackingType,
  target: z.number(),
  unit: z.string().nullable(),
  scheduleType: ScheduleType,
  scheduleDays: z.array(z.number()),
  timeOfDay: TimeOfDay,
  startDate: z.iso.date(),
  status: HabitStatus,
});

export const HabitFields = {
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable(),
  category: z.string().trim().min(1).max(40),
  color: HabitColor,
  trackingType: TrackingType,
  target: z.number().positive().max(100000),
  unit: z.string().trim().max(20).nullable(),
  scheduleType: ScheduleType,
  scheduleDays: z.array(z.number().int().min(0).max(6)).max(7),
  timeOfDay: TimeOfDay,
};

export const HabitLog = z.object({
  status: LogStatus,
  value: z.number(),
  note: z.string().nullable(),
});

export const HABIT_COLUMNS =
  "id, name, description, category, color, tracking_type, target, unit, schedule_type, schedule_days, time_of_day, start_date, status" as const;

export interface HabitRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: string;
  tracking_type: string;
  target: number;
  unit: string | null;
  schedule_type: string;
  schedule_days: number[];
  time_of_day: string;
  start_date: string;
  status: string;
}

export function toHabit(row: HabitRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    color: row.color as z.infer<typeof HabitColor>,
    trackingType: row.tracking_type as z.infer<typeof TrackingType>,
    target: Number(row.target),
    unit: row.unit,
    scheduleType: row.schedule_type as z.infer<typeof ScheduleType>,
    scheduleDays: row.schedule_days,
    timeOfDay: row.time_of_day as z.infer<typeof TimeOfDay>,
    startDate: row.start_date,
    status: row.status as z.infer<typeof HabitStatus>,
  };
}

export function toHabitRow(input: {
  name?: string | undefined;
  description?: string | null | undefined;
  category?: string | undefined;
  color?: string | undefined;
  trackingType?: string | undefined;
  target?: number | undefined;
  unit?: string | null | undefined;
  scheduleType?: string | undefined;
  scheduleDays?: number[] | undefined;
  timeOfDay?: string | undefined;
  status?: string | undefined;
}) {
  return {
    name: input.name,
    description: input.description,
    category: input.category,
    color: input.color,
    tracking_type: input.trackingType,
    target: input.target,
    unit: input.unit,
    schedule_type: input.scheduleType,
    schedule_days: input.scheduleDays,
    time_of_day: input.timeOfDay,
    status: input.status,
  };
}
