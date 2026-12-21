// MILLIONmac: design your day. Shared look and wording for habits: hues, states, schedules and dates.
import type { SFSymbol } from "expo-symbols";

import type { ListHabitsOutput } from "./api.gen";
import { useAppColorScheme, useThemeColors } from "./theme";

export type Habit = ListHabitsOutput["habits"][number];

const hues = {
  dark: { blue: "#5b9dff", cyan: "#2ed3e6", violet: "#a48bff", green: "#b8f23c", orange: "#ff9a3d", pink: "#ff7eb6" },
  light: { blue: "#1d5ce8", cyan: "#0b7e8f", violet: "#6b46e0", green: "#3d7a00", orange: "#b85800", pink: "#c9287a" },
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

/** What a person can say they want more of. `category` is the habit category it maps to. */
export const FOCUS_AREAS = [
  { value: "Health", label: "Health", category: "Health" },
  { value: "Learning", label: "Learning", category: "Learning" },
  { value: "Mind", label: "Calm mind", category: "Mind" },
  { value: "Work", label: "Deep work", category: "Work" },
  { value: "Sleep", label: "Better sleep", category: "Health" },
  { value: "People", label: "Time with people", category: "General" },
] as const;

export interface HabitIdea {
  focus: (typeof FOCUS_AREAS)[number]["value"];
  name: string;
  color: HabitColor;
  trackingType: "check" | "number" | "duration";
  target: number;
  unit: string | null;
}

/** Starting points for a first habit, two per focus area. The person can change every part. */
export const HABIT_IDEAS: HabitIdea[] = [
  { focus: "Health", name: "Walk", color: "green", trackingType: "duration", target: 30, unit: "min" },
  { focus: "Health", name: "Drink water", color: "cyan", trackingType: "number", target: 8, unit: "glasses" },
  { focus: "Learning", name: "Read", color: "blue", trackingType: "number", target: 20, unit: "pages" },
  { focus: "Learning", name: "Practise a language", color: "violet", trackingType: "duration", target: 15, unit: "min" },
  { focus: "Mind", name: "Meditate", color: "violet", trackingType: "duration", target: 10, unit: "min" },
  { focus: "Mind", name: "Write in a journal", color: "pink", trackingType: "check", target: 1, unit: null },
  { focus: "Work", name: "Deep work", color: "blue", trackingType: "duration", target: 60, unit: "min" },
  { focus: "Work", name: "Plan tomorrow", color: "orange", trackingType: "check", target: 1, unit: null },
  { focus: "Sleep", name: "No screens before bed", color: "violet", trackingType: "check", target: 1, unit: null },
  { focus: "Sleep", name: "In bed on time", color: "cyan", trackingType: "check", target: 1, unit: null },
  { focus: "People", name: "Call someone", color: "pink", trackingType: "check", target: 1, unit: null },
  { focus: "People", name: "Dinner without phones", color: "orange", trackingType: "check", target: 1, unit: null },
];

/** Ideas for the chosen focus areas, in the order chosen; with none chosen, one idea from each area. */
export function ideasFor(focusAreas: readonly string[]): HabitIdea[] {
  const picked = focusAreas.flatMap((f) => HABIT_IDEAS.filter((i) => i.focus === f));
  if (picked.length) return picked.slice(0, 6);
  return FOCUS_AREAS.map((f) => HABIT_IDEAS.find((i) => i.focus === f.value)).filter((i): i is HabitIdea => !!i);
}

/** Meals of the day, in the order a day usually runs. */
export const MEALS = [
  { value: "breakfast", label: "Breakfast" },
  { value: "first_meal", label: "First meal after waking" },
  { value: "lunch", label: "Lunch" },
  { value: "snack", label: "Evening snack" },
  { value: "pre_workout", label: "Pre-workout" },
  { value: "post_workout", label: "Post-workout" },
  { value: "dinner", label: "Dinner" },
  { value: "shift_meal", label: "Shift-time meal" },
] as const;
export type MealValue = (typeof MEALS)[number]["value"];

export function mealLabel(meal: string): string {
  return MEALS.find((m) => m.value === meal)?.label ?? "Other";
}

/** The meal most people are logging at this hour; the person can change it. */
export function mealForHour(hour: number): MealValue {
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 19) return "snack";
  return "dinner";
}

export const FOOD_GROUPS = [
  { value: "protein", label: "Protein" },
  { value: "carbs", label: "Carbs" },
  { value: "fats", label: "Healthy fats" },
  { value: "fruit", label: "Fruit" },
  { value: "vegetables", label: "Vegetables" },
] as const;

export function dietLabel(diet: string): string {
  switch (diet) {
    case "vegan":
      return "Vegan";
    case "vegetarian":
      return "Vegetarian";
    case "egg":
      return "Contains egg";
    case "non_vegetarian":
      return "Non-vegetarian";
    default:
      return "Other";
  }
}

/** Whether a food fits the diet a person follows. Mixed and non-vegetarian diets fit everything. */
export function fitsDiet(foodDiet: string, preference: string | null): boolean {
  if (preference === "vegan") return foodDiet === "vegan";
  if (preference === "vegetarian") return foodDiet === "vegan" || foodDiet === "vegetarian";
  return true;
}

export function formatKcal(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function formatServings(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace(/\.5$/, "½").replace(/^0½$/, "½");
}

/** The kinds of meal a food is suggested for, in the order a day runs. */
export const MEAL_KINDS = [
  { value: "first", label: "First meal" },
  { value: "main", label: "Main meals" },
  { value: "light", label: "Light meals" },
  { value: "snack", label: "Snacks" },
] as const;

/** A stored 24-hour time ("16:45") in the phone's own clock style. */
export function formatClock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export const EXERCISE_CATEGORIES = [
  { value: "upper", label: "Upper body" },
  { value: "lower", label: "Lower body" },
  { value: "core", label: "Core" },
  { value: "full", label: "Full body" },
] as const;

export function exerciseCategoryLabel(category: string): string {
  return EXERCISE_CATEGORIES.find((c) => c.value === category)?.label ?? "Other";
}

export function difficultyLabel(difficulty: string): string {
  switch (difficulty) {
    case "beginner":
      return "Beginner";
    case "intermediate":
      return "Intermediate";
    case "advanced":
      return "Advanced";
    default:
      return "Other";
  }
}

/** Minutes after midnight for a stored 24-hour time ("16:45"). */
export function minutesOf(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

/** The meal that comes up next on the person's own clock. */
export function nextSlot<T extends { time: string }>(slots: readonly T[], now = new Date()): T | null {
  const minute = now.getHours() * 60 + now.getMinutes();
  let best: { slot: T; wait: number } | null = null;
  for (const slot of slots) {
    const wait = (minutesOf(slot.time) - minute + 1440) % 1440;
    if (!best || wait < best.wait) best = { slot, wait };
  }
  return best?.slot ?? null;
}

/** A symbol for a habit, from what it is about, else from how it is tracked. */
export function habitSymbol(habit: Pick<Habit, "category" | "trackingType">): SFSymbol {
  switch (habit.category.toLowerCase()) {
    case "health":
      return "heart";
    case "fitness":
      return "figure.run";
    case "learning":
      return "book";
    case "mind":
      return "brain.head.profile";
    case "work":
      return "briefcase";
    default:
      return habit.trackingType === "duration" ? "timer" : habit.trackingType === "number" ? "gauge" : "checkmark.circle";
  }
}

/** Kilograms as people say them: "62.5", "1,240". */
export function formatKg(kg: number): string {
  return (Math.round(kg * 10) / 10).toLocaleString(undefined, { maximumFractionDigits: 1 });
}

/** One logged set: "8 × 60 kg", or "12 reps" for a bodyweight set. */
export function formatSet(set: { reps: number; weightKg: number | null }): string {
  return set.weightKg === null ? `${set.reps} reps` : `${set.reps} × ${formatKg(set.weightKg)} kg`;
}

/** A stored calendar date ("2026-12-21") as "Mon, Dec 21", or "Today". */
export function formatDay(date: string, today = localDate()): string {
  if (date === today) return "Today";
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** A number a person typed, with a comma or a dot; null when it is not a number. */
export function parseAmount(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(n) ? n : null;
}

/** "1 set", "3 sets". */
export function countOf(n: number, thing: string): string {
  return `${n} ${thing}${n === 1 ? "" : "s"}`;
}
