// MILLIONmac productivity rules. Pure functions: no server or database imports, so they are testable and reusable.
// - A day's habit completion = completed scheduled habits / total scheduled habits x 100.
// - Days with nothing scheduled have no percentage (null) and never count as missed.
// - A skipped habit is never counted as completed.

export type ScheduleType = "daily" | "weekdays" | "weekends" | "custom";
export type LogStatus = "completed" | "in_progress" | "skipped";

export interface SchedulableHabit {
  scheduleType: ScheduleType;
  /** 0 = Sunday ... 6 = Saturday; only read for "custom". */
  scheduleDays: number[];
  /** YYYY-MM-DD */
  startDate: string;
  status: "active" | "paused" | "archived";
}

/** Day of week (0 = Sunday) of a YYYY-MM-DD calendar date, independent of any timezone. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + days)).toISOString().slice(0, 10);
}

export function isScheduled(habit: SchedulableHabit, date: string): boolean {
  if (habit.status !== "active") return false;
  if (date < habit.startDate) return false;
  const day = weekdayOf(date);
  switch (habit.scheduleType) {
    case "daily":
      return true;
    case "weekdays":
      return day >= 1 && day <= 5;
    case "weekends":
      return day === 0 || day === 6;
    case "custom":
      return habit.scheduleDays.includes(day);
  }
}

export interface DaySummary {
  scheduled: number;
  completed: number;
  inProgress: number;
  skipped: number;
  pending: number;
  /** null when nothing was scheduled, so no misleading 0% or 100% is shown. */
  percent: number | null;
}

/** One entry per habit scheduled that day: its log status, or null when nothing was logged. */
export function summarizeDay(statuses: (LogStatus | null)[]): DaySummary {
  const scheduled = statuses.length;
  const completed = statuses.filter((s) => s === "completed").length;
  const inProgress = statuses.filter((s) => s === "in_progress").length;
  const skipped = statuses.filter((s) => s === "skipped").length;
  return {
    scheduled,
    completed,
    inProgress,
    skipped,
    pending: scheduled - completed - inProgress - skipped,
    percent: scheduled === 0 ? null : Math.round((completed / scheduled) * 100),
  };
}

export interface StreakDay {
  scheduled: number;
  completed: number;
}

/**
 * Streak of perfect days (every scheduled habit completed). `days` runs oldest to newest and ends on today.
 * Days with nothing scheduled neither break nor extend a streak. Today, while unfinished, does not break the current one.
 */
export function streaks(days: StreakDay[]): { current: number; longest: number } {
  let longest = 0;
  let run = 0;
  let current = 0;
  days.forEach((day, i) => {
    const isToday = i === days.length - 1;
    if (day.scheduled === 0) {
      // neutral
    } else if (day.completed >= day.scheduled) {
      run += 1;
    } else if (!isToday) {
      run = 0;
    }
    longest = Math.max(longest, run);
    if (isToday) current = run;
  });
  return { current, longest };
}
