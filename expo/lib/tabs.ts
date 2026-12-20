import type { TabAction } from "@/components/tab-action-shared";

// One list for the phones' native tab bar and the web layout.
export const tabs = [
  { name: "index", title: "Today", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "habits", title: "Habits", sf: { default: "checklist", selected: "checklist" }, md: "checklist", web: "checklist" },
  { name: "nutrition", title: "Nutrition", sf: { default: "fork.knife", selected: "fork.knife" }, md: "restaurant", web: "restaurant" },
  { name: "gym", title: "Gym", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "profile", title: "You", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
] as const;

export const tabAction: TabAction = { title: "New habit", sf: "plus", md: "add", web: "add", href: "/habit" };
