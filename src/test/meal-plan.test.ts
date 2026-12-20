import { describe, expect, it } from "vitest";

import {
  fitsDiet,
  MEAL_IDEAS,
  PATTERNS,
  planDay,
  scaleServings,
  suitsOf,
  timeBetween,
} from "@/lib/meal-plan";

describe("meal plan by shift", () => {
  it("gives every pattern calorie shares that add up to the whole day", () => {
    for (const slots of Object.values(PATTERNS)) {
      expect(slots.reduce((a, s) => a + s.share, 0)).toBe(100);
    }
  });

  it("plans a night shift around waking, not the clock: first meal, pre-shift meal, shift meal, snack, light meal", () => {
    const plan = planDay("night_shift", "16:00", "08:00", 2000);
    expect(plan.slots.map((s) => s.meal)).toEqual([
      "first_meal",
      "lunch",
      "shift_meal",
      "snack",
      "dinner",
    ]);
    expect(plan.slots.map((s) => s.time)).toEqual(["16:45", "20:00", "00:00", "03:30", "06:30"]);
    expect(plan.slots.map((s) => s.targetCalories)).toEqual([500, 600, 400, 200, 300]);
    expect(plan.timesAssumed).toBe(false);
  });

  it("plans a day worker's breakfast, lunch, snack and dinner", () => {
    const plan = planDay("corporate", "07:00", "23:00", null);
    expect(plan.slots.map((s) => s.meal)).toEqual(["breakfast", "lunch", "snack", "dinner"]);
    expect(plan.slots.map((s) => s.time)).toEqual(["08:00", "13:00", "17:00", "20:15"]);
    expect(plan.slots.every((s) => s.targetCalories === null)).toBe(true);
  });

  it("says when the times are assumed because the person has not set them", () => {
    expect(planDay("night_shift", null, null, null).timesAssumed).toBe(true);
  });

  it("crosses midnight", () => {
    expect(timeBetween("22:00", "06:00", 0.5)).toBe("02:00");
  });

  it("keeps a scaled meal between half and double its starting amounts, in half servings", () => {
    expect(scaleServings(1, 400, null)).toBe(1);
    expect(scaleServings(1, 400, 600)).toBe(1.5);
    expect(scaleServings(1, 400, 4000)).toBe(2);
    expect(scaleServings(1, 400, 50)).toBe(0.5);
  });

  it("filters by diet and tags foods with the meals they suit", () => {
    expect(fitsDiet("egg", "vegetarian")).toBe(false);
    expect(fitsDiet("vegetarian", "vegan")).toBe(false);
    expect(fitsDiet("non_vegetarian", "mixed")).toBe(true);
    expect(suitsOf("oats")).toEqual(["first"]);
    expect(suitsOf("chapati")).toEqual(["main", "light"]);
    expect(new Set(MEAL_IDEAS.map((i) => i.key)).size).toBe(MEAL_IDEAS.length);
  });
});
