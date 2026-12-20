import { describe, expect, it } from "vitest";

import {
  estimateTargets,
  intakeOf,
  isConfirmedAdult,
  missingDetails,
  restingEnergy,
  sumIntake,
} from "@/lib/nutrition";

const man = {
  age: 30,
  sex: "male" as const,
  heightCm: 180,
  weightKg: 80,
  activityLevel: "moderate" as const,
  fitnessGoal: "maintain" as const,
};

describe("daily targets", () => {
  it("estimates resting energy with Mifflin-St Jeor", () => {
    expect(restingEnergy(80, 180, 30, "male")).toBe(1780);
    expect(restingEnergy(60, 165, 25, "female")).toBe(1345.25);
    // Sex is optional: without it the midpoint of the two equations is used.
    expect(restingEnergy(80, 180, 30, null)).toBe(1697);
  });
  it("turns resting energy into calories, protein, fat, carbs, fibre and water", () => {
    const t = estimateTargets(man);
    expect(t).toMatchObject({
      restingCalories: 1780,
      maintenanceCalories: 2759,
      calories: 2760,
      proteinG: 96,
      fatG: 77,
      carbsG: 421,
      fiberG: 39,
      waterMl: 2800,
    });
  });
  it("never sets a weight-loss target more than 15% below maintenance", () => {
    for (const activityLevel of [
      "sedentary",
      "light",
      "moderate",
      "active",
      "very_active",
    ] as const) {
      const t = estimateTargets({ ...man, activityLevel, fitnessGoal: "lose" });
      expect(t).not.toBeNull();
      if (!t) continue;
      expect(t.calories).toBeGreaterThanOrEqual(t.maintenanceCalories * 0.85);
      expect(t.calories).toBeGreaterThan(t.restingCalories);
    }
  });
  it("adds calories for muscle building and weight gain", () => {
    expect(estimateTargets({ ...man, fitnessGoal: "muscle" })?.calories).toBe(3030);
    expect(estimateTargets({ ...man, fitnessGoal: "gain" })?.calories).toBe(3170);
  });
  it("rounds a fractional weight-loss floor upward, not below the safe floor", () => {
    const t = estimateTargets({ ...man, weightKg: 72.4, activityLevel: "sedentary", fitnessGoal: "lose" });
    expect(t?.calories).toBe(1740);
    expect(t?.calories).toBeGreaterThanOrEqual(2044.8 * 0.85);
  });
  it("does not assume a birthday has happened when only the birth year is known", () => {
    expect(isConfirmedAdult(2009, "2027-01-01")).toBe(false);
    expect(isConfirmedAdult(2009, "2027-12-31")).toBe(false);
    expect(isConfirmedAdult(2009, "2028-01-01")).toBe(true);
    expect(isConfirmedAdult(null, "2028-01-01")).toBe(false);
  });
  it("gives no targets while details are missing or for people under 18", () => {
    expect(estimateTargets({ ...man, weightKg: null })).toBeNull();
    expect(missingDetails({ ...man, weightKg: null, fitnessGoal: null })).toEqual([
      "weight",
      "goal",
    ]);
    expect(estimateTargets({ ...man, age: 16 })).toBeNull();
  });
});

describe("food intake", () => {
  // USDA values per 100 g for a hard-boiled egg.
  const egg = { kcal: 155, protein: 12.58, carbs: 1.12, fat: 10.61, fiber: 0 };
  it("scales values per 100 g by the grams eaten", () => {
    expect(intakeOf(egg, 50, 2)).toEqual({
      calories: 155,
      protein: 12.6,
      carbs: 1.1,
      fat: 10.6,
      fiber: 0,
    });
    expect(intakeOf(egg, 50, 0.5).calories).toBe(39);
  });
  it("adds up a day", () => {
    const rice = intakeOf(
      { kcal: 130, protein: 2.69, carbs: 28.17, fat: 0.28, fiber: 0.4 },
      158,
      1,
    );
    expect(sumIntake([intakeOf(egg, 50, 2), rice])).toEqual({
      calories: 360,
      protein: 16.9,
      carbs: 45.6,
      fat: 11,
      fiber: 0.6,
    });
    expect(sumIntake([]).calories).toBe(0);
  });
});
