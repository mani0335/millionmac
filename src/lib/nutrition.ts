// MILLIONmac nutrition estimates. Pure functions: every figure the app shows comes from here and from stored records.
// These are estimates for healthy adults, never a medical prescription.

export type Sex = "female" | "male";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type FitnessGoal = "lose" | "maintain" | "muscle" | "gain" | "general";

/** Multipliers applied to resting energy use to estimate a whole day. */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** How far the calorie target sits from maintenance. Weight loss is capped at a 15% deficit. */
export const GOAL_ADJUSTMENT: Record<FitnessGoal, number> = {
  lose: -0.15,
  maintain: 0,
  muscle: 0.1,
  gain: 0.15,
  general: 0,
};

/** Grams of protein per kilogram of body weight. */
export const PROTEIN_PER_KG: Record<FitnessGoal, number> = {
  lose: 1.6,
  maintain: 1.2,
  muscle: 1.8,
  gain: 1.6,
  general: 1.2,
};

export const FAT_SHARE = 0.25;
export const FIBER_PER_1000_KCAL = 14;
export const WATER_ML_PER_KG = 35;
export const MIN_AGE = 18;

/** A birth year alone cannot establish whether this year's birthday has happened. */
export function isConfirmedAdult(birthYear: number | null, date: string): boolean {
  if (birthYear === null) return false;
  return Number(date.slice(0, 4)) - birthYear - 1 >= MIN_AGE;
}

export interface BodyDetails {
  age: number | null;
  sex: Sex | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: ActivityLevel | null;
  fitnessGoal: FitnessGoal | null;
}

export type MissingDetail = "age" | "height" | "weight" | "activity" | "goal";

/** What still has to be filled in before targets can be estimated. */
export function missingDetails(b: BodyDetails): MissingDetail[] {
  const missing: MissingDetail[] = [];
  if (b.age === null) missing.push("age");
  if (b.heightCm === null) missing.push("height");
  if (b.weightKg === null) missing.push("weight");
  if (b.activityLevel === null) missing.push("activity");
  if (b.fitnessGoal === null) missing.push("goal");
  return missing;
}

/**
 * Resting energy use (kcal a day) by the Mifflin-St Jeor equation:
 * 10 x kg + 6.25 x cm - 5 x age, then +5 for men and -161 for women.
 * When sex is not given, the midpoint of the two (-78) is used.
 */
export function restingEnergy(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex | null,
): number {
  const offset = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  return 10 * weightKg + 6.25 * heightCm - 5 * age + offset;
}

export interface Targets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterMl: number;
  /** The steps behind the figures, so the app can explain them. */
  restingCalories: number;
  maintenanceCalories: number;
  activityFactor: number;
  adjustmentPercent: number;
  proteinPerKg: number;
}

/** Daily targets, or null while details are missing or the person is under 18. */
export function estimateTargets(b: BodyDetails): Targets | null {
  if (
    b.age === null ||
    b.heightCm === null ||
    b.weightKg === null ||
    b.activityLevel === null ||
    b.fitnessGoal === null
  ) {
    return null;
  }
  if (b.age < MIN_AGE) return null;
  const resting = restingEnergy(b.weightKg, b.heightCm, b.age, b.sex);
  const activityFactor = ACTIVITY_FACTORS[b.activityLevel];
  const maintenance = resting * activityFactor;
  const adjustment = GOAL_ADJUSTMENT[b.fitnessGoal];
  // Respect both the precise maintenance value and the rounded value shown in the app.
  const base = adjustment < 0 ? Math.max(maintenance, Math.round(maintenance)) : maintenance;
  const adjusted = (base * (1 + adjustment)) / 10;
  const calories = (adjustment < 0 ? Math.ceil(adjusted) : Math.round(adjusted)) * 10;
  const proteinPerKg = PROTEIN_PER_KG[b.fitnessGoal];
  const proteinG = Math.round(proteinPerKg * b.weightKg);
  const fatG = Math.round((calories * FAT_SHARE) / 9);
  const carbsG = Math.max(0, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
  return {
    calories,
    proteinG,
    carbsG,
    fatG,
    fiberG: Math.round((calories / 1000) * FIBER_PER_1000_KCAL),
    waterMl: Math.round((b.weightKg * WATER_ML_PER_KG) / 50) * 50,
    restingCalories: Math.round(resting),
    maintenanceCalories: Math.round(maintenance),
    activityFactor,
    adjustmentPercent: Math.round(adjustment * 100),
    proteinPerKg,
  };
}

export interface Per100g {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
}

export interface Intake {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** What a number of servings of a food provides: values per 100 g x grams eaten / 100. */
export function intakeOf(food: Per100g, servingGrams: number, servings: number): Intake {
  const factor = (servingGrams * servings) / 100;
  return {
    calories: Math.round(food.kcal * factor),
    protein: round1(food.protein * factor),
    carbs: round1(food.carbs * factor),
    fat: round1(food.fat * factor),
    fiber: round1((food.fiber ?? 0) * factor),
  };
}

export function sumIntake(items: Intake[]): Intake {
  const t = items.reduce(
    (a, i) => ({
      calories: a.calories + i.calories,
      protein: a.protein + i.protein,
      carbs: a.carbs + i.carbs,
      fat: a.fat + i.fat,
      fiber: a.fiber + i.fiber,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
  return {
    calories: t.calories,
    protein: round1(t.protein),
    carbs: round1(t.carbs),
    fat: round1(t.fat),
    fiber: round1(t.fiber),
  };
}
