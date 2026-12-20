// LIFEOS: design your day. Shared look and wording for habits: hues, states, schedules and dates.
import type { ListHabitsOutput } from "./api.gen";
import { useAppColorScheme, useThemeColors } from "./theme";

export type Habit = ListHabitsOutput["habits"][number];

const hues = {
  dark: { blue: "#5b9dff", cyan: "#3ccfe0", violet: "#a48bff", green: "#4cd08a", orange: "#ffa24a", pink: "#ff7eb6" },
  light: { blue: "#1d5ce8", cyan: "#0b8a9c", violet: "#6b46e0", green: "#12855a", orange: "#c25e00", pink: "#c9287a" },
} as const;

export const HABIT_COLORS = ["blue", "cyan", "violet", "green", "orange", "pink"] as const;
export type HabitColor = (typeof HABIT_COLORS)[number];

/** Habit hues and state colors for the current appearance. Green = done, orange = in progress, grey = skipped. */
export function useLifeColors() {
  const scheme = useAppColorScheme();
  const theme = useThemeColors();
  const h = hues[scheme];
  return {
    hue: (color: string): string => (color in h ? h[color as HabitColor] : h.blue),
    done: h.green,
    inProgress: h.orange,
    skipped: theme.mutedForeground,
  };
}

export const TIMES_OF_DAY = [
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
] as const;

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

const two = (n: number) => String(n).padStart(2, "0");

/** The phone's own calendar date, so "today" follows the person's timezone. */
export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).getDay();
}

export function scheduleLabel(habit: Pick<Habit, "scheduleType" | "scheduleDays">): string {
  switch (habit.scheduleType) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Weekdays";
    case "weekends":
      return "Weekends";
    case "custom":
      return habit.scheduleDays.length
        ? [...habit.scheduleDays].sort().map((d) => DAY_NAMES[d]).join(", ")
        : "No days chosen";
    default:
      return "Other schedule";
  }
}

export function targetLabel(habit: Pick<Habit, "trackingType" | "target" | "unit">): string | null {
  if (habit.trackingType === "duration") return `${formatAmount(habit.target)} min`;
  if (habit.trackingType === "number") return `${formatAmount(habit.target)}${habit.unit ? ` ${habit.unit}` : ""}`;
  return null;
}

export function formatAmount(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}

/** How much one tap of + adds to a measured habit. */
export function stepFor(habit: Pick<Habit, "trackingType" | "target">): number {
  if (habit.trackingType === "duration") return habit.target >= 30 ? 5 : 1;
  return habit.target > 20 ? Math.max(1, Math.round(habit.target / 10)) : habit.target < 5 ? 0.5 : 1;
}

/** An encouraging line that only states what the records show. */
export function dayMessage(s: { scheduled: number; completed: number; pending: number; inProgress: number }): string {
  if (s.scheduled === 0) return "Nothing scheduled today.";
  if (s.completed === s.scheduled) return "Every habit done today.";
  const left = s.scheduled - s.completed;
  if (s.completed === 0) return `${left} to do. Start with the first one.`;
  if (s.completed * 2 >= s.scheduled) return `Past halfway. ${left} to go.`;
  return `${s.completed} done, ${left} to go.`;
}
