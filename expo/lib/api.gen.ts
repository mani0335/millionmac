// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddFoodLogInput {
  date: string;
  meal: "breakfast" | "first_meal" | "lunch" | "snack" | "pre_workout" | "post_workout" | "dinner" | "shift_meal";
  foodId: string;
  servings: number;
}
export interface AddFoodLogOutput {
  id: string;
  meal:
    | "breakfast"
    | "first_meal"
    | "lunch"
    | "snack"
    | "pre_workout"
    | "post_workout"
    | "dinner"
    | "shift_meal"
    | "__unknown__";
  servings: number;
  food: {
    id: string;
    name: string;
    group: "protein" | "carbs" | "fats" | "fruit" | "vegetables" | "__unknown__";
    diet: "vegan" | "vegetarian" | "egg" | "non_vegetarian" | "__unknown__";
    servingLabel: string;
    servingGrams: number;
    perServing: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
    slug: string;
  };
  eaten: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
}
export function addFoodLog(input: AddFoodLogInput): Promise<AddFoodLogOutput> {
  return api.post<AddFoodLogOutput>(`/api/public/food-logs`, input).then((data) => _knownEnums(data, {"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]}}}}}) as AddFoodLogOutput);
}

export interface CreateHabitInput {
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink";
  trackingType: "check" | "number" | "duration";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom";
  /**
   * @maxItems 7
   */
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night";
  startDate: string;
}
export interface CreateHabitOutput {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
  trackingType: "check" | "number" | "duration" | "__unknown__";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
  startDate: string;
  status: "active" | "paused" | "archived" | "__unknown__";
}
export function createHabit(input: CreateHabitInput): Promise<CreateHabitOutput> {
  return api.post<CreateHabitOutput>(`/api/public/habits`, input).then((data) => _knownEnums(data, {"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}) as CreateHabitOutput);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteFoodLogInput {
  id: string;
}
export interface DeleteFoodLogOutput {
  ok: boolean;
}
export function deleteFoodLog(input: DeleteFoodLogInput): Promise<DeleteFoodLogOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteFoodLogOutput>(`/api/public/food-logs/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteHabitInput {
  id: string;
}
export interface DeleteHabitOutput {
  ok: boolean;
}
export function deleteHabit(input: DeleteHabitInput): Promise<DeleteHabitOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteHabitOutput>(`/api/public/habits/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetDayInput {
  date: string;
}
export interface GetDayOutput {
  date: string;
  items: {
    habit: {
      id: string;
      name: string;
      description: string | null;
      category: string;
      color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
      trackingType: "check" | "number" | "duration" | "__unknown__";
      target: number;
      unit: string | null;
      scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
      scheduleDays: number[];
      timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
      startDate: string;
      status: "active" | "paused" | "archived" | "__unknown__";
    };
    log: {
      status: "completed" | "in_progress" | "skipped" | "__unknown__";
      value: number;
      note: string | null;
    } | null;
  }[];
  summary: {
    scheduled: number;
    completed: number;
    inProgress: number;
    skipped: number;
    pending: number;
    percent: number | null;
  };
  streak: {
    current: number;
    longest: number;
  };
  week: {
    date: string;
    percent: number | null;
  }[];
  habitCount: number;
}
export function getDay(input: GetDayInput): Promise<GetDayOutput> {
  return api.get<GetDayOutput>(`/api/public/day` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"items":{"items":{"props":{"habit":{"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}},"log":{"anyOf":{"object":{"props":{"status":{"enum":["completed","in_progress","skipped"]}}}}}}}}}}) as GetDayOutput);
}

export interface GetFoodInput {
  id: string;
}
export interface GetFoodOutput {
  id: string;
  name: string;
  group: "protein" | "carbs" | "fats" | "fruit" | "vegetables" | "__unknown__";
  diet: "vegan" | "vegetarian" | "egg" | "non_vegetarian" | "__unknown__";
  servingLabel: string;
  servingGrams: number;
  perServing: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  slug: string;
  micros: {
    label: string;
    amount: number;
    unit: string;
  }[];
  source: string;
  sourceName: string | null;
}
export function getFood(input: GetFoodInput): Promise<GetFoodOutput> {
  const { id, ...rest } = input;
  return api.get<GetFoodOutput>(`/api/public/foods/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]}}}) as GetFoodOutput);
}

export interface GetNutritionDayInput {
  date: string;
}
export interface GetNutritionDayOutput {
  date: string;
  targets: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    waterMl: number;
    restingCalories: number;
    maintenanceCalories: number;
    activityFactor: number;
    adjustmentPercent: number;
    proteinPerKg: number;
  } | null;
  missing: ("age" | "height" | "weight" | "activity" | "goal" | "__unknown__")[];
  underAge: boolean;
  entries: {
    id: string;
    meal:
      | "breakfast"
      | "first_meal"
      | "lunch"
      | "snack"
      | "pre_workout"
      | "post_workout"
      | "dinner"
      | "shift_meal"
      | "__unknown__";
    servings: number;
    food: {
      id: string;
      name: string;
      group: "protein" | "carbs" | "fats" | "fruit" | "vegetables" | "__unknown__";
      diet: "vegan" | "vegetarian" | "egg" | "non_vegetarian" | "__unknown__";
      servingLabel: string;
      servingGrams: number;
      perServing: {
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        fiber: number;
      };
      slug: string;
    };
    eaten: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
  }[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
}
export function getNutritionDay(input: GetNutritionDayInput): Promise<GetNutritionDayOutput> {
  return api.get<GetNutritionDayOutput>(`/api/public/nutrition-day` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"missing":{"items":{"enum":["age","height","weight","activity","goal"]}},"entries":{"items":{"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]}}}}}}}}) as GetNutritionDayOutput);
}

export interface GetProfileOutput {
  fullName: string | null;
  timezone: string;
  wakeTime: string | null;
  sleepTime: string | null;
  focusAreas: string[];
  peakTime: ("morning" | "afternoon" | "evening" | "night" | "__unknown__") | null;
  onboardedAt: string | null;
  lifestyle:
    | (
        | "corporate"
        | "night_shift"
        | "day_shift"
        | "rotational_shift"
        | "work_from_home"
        | "college_student"
        | "engineering_student"
        | "exam_student"
        | "freelancer"
        | "self_employed"
        | "other"
        | "__unknown__"
      )
    | null;
  age: number | null;
  sex: ("female" | "male" | "__unknown__") | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  activityLevel: ("sedentary" | "light" | "moderate" | "active" | "very_active" | "__unknown__") | null;
  fitnessGoal: ("lose" | "maintain" | "muscle" | "gain" | "general" | "__unknown__") | null;
  dietPreference: ("vegetarian" | "vegan" | "non_vegetarian" | "mixed" | "__unknown__") | null;
  allergies: string | null;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`).then((data) => _knownEnums(data, {"props":{"peakTime":{"anyOf":{"string":{"enum":["morning","afternoon","evening","night"]}}},"lifestyle":{"anyOf":{"string":{"enum":["corporate","night_shift","day_shift","rotational_shift","work_from_home","college_student","engineering_student","exam_student","freelancer","self_employed","other"]}}},"sex":{"anyOf":{"string":{"enum":["female","male"]}}},"activityLevel":{"anyOf":{"string":{"enum":["sedentary","light","moderate","active","very_active"]}}},"fitnessGoal":{"anyOf":{"string":{"enum":["lose","maintain","muscle","gain","general"]}}},"dietPreference":{"anyOf":{"string":{"enum":["vegetarian","vegan","non_vegetarian","mixed"]}}}}}) as GetProfileOutput);
}

export interface ListFoodsOutput {
  foods: {
    id: string;
    name: string;
    group: "protein" | "carbs" | "fats" | "fruit" | "vegetables" | "__unknown__";
    diet: "vegan" | "vegetarian" | "egg" | "non_vegetarian" | "__unknown__";
    servingLabel: string;
    servingGrams: number;
    perServing: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
    slug: string;
  }[];
}
export function listFoods(): Promise<ListFoodsOutput> {
  return api.get<ListFoodsOutput>(`/api/public/foods`).then((data) => _knownEnums(data, {"props":{"foods":{"items":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]}}}}}}) as ListFoodsOutput);
}

export interface ListHabitsOutput {
  habits: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
    trackingType: "check" | "number" | "duration" | "__unknown__";
    target: number;
    unit: string | null;
    scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
    scheduleDays: number[];
    timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
    startDate: string;
    status: "active" | "paused" | "archived" | "__unknown__";
  }[];
}
export function listHabits(): Promise<ListHabitsOutput> {
  return api.get<ListHabitsOutput>(`/api/public/habits`).then((data) => _knownEnums(data, {"props":{"habits":{"items":{"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}}}}) as ListHabitsOutput);
}

export interface SetHabitLogInput {
  habitId: string;
  date: string;
  status: ("completed" | "in_progress" | "skipped") | null;
  value?: number;
  note?: string | null;
}
export interface SetHabitLogOutput {
  log: {
    status: "completed" | "in_progress" | "skipped" | "__unknown__";
    value: number;
    note: string | null;
  } | null;
}
export function setHabitLog(input: SetHabitLogInput): Promise<SetHabitLogOutput> {
  return api.put<SetHabitLogOutput>(`/api/public/habit-logs`, input).then((data) => _knownEnums(data, {"props":{"log":{"anyOf":{"object":{"props":{"status":{"enum":["completed","in_progress","skipped"]}}}}}}}) as SetHabitLogOutput);
}

export interface UpdateFoodLogInput {
  id: string;
  servings?: number;
  meal?: "breakfast" | "first_meal" | "lunch" | "snack" | "pre_workout" | "post_workout" | "dinner" | "shift_meal";
}
export interface UpdateFoodLogOutput {
  id: string;
  meal:
    | "breakfast"
    | "first_meal"
    | "lunch"
    | "snack"
    | "pre_workout"
    | "post_workout"
    | "dinner"
    | "shift_meal"
    | "__unknown__";
  servings: number;
  food: {
    id: string;
    name: string;
    group: "protein" | "carbs" | "fats" | "fruit" | "vegetables" | "__unknown__";
    diet: "vegan" | "vegetarian" | "egg" | "non_vegetarian" | "__unknown__";
    servingLabel: string;
    servingGrams: number;
    perServing: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
    slug: string;
  };
  eaten: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
}
export function updateFoodLog(input: UpdateFoodLogInput): Promise<UpdateFoodLogOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateFoodLogOutput>(`/api/public/food-logs/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]}}}}}) as UpdateFoodLogOutput);
}

export interface UpdateHabitInput {
  id: string;
  name?: string;
  description?: string | null;
  category?: string;
  color?: "blue" | "cyan" | "violet" | "green" | "orange" | "pink";
  trackingType?: "check" | "number" | "duration";
  target?: number;
  unit?: string | null;
  scheduleType?: "daily" | "weekdays" | "weekends" | "custom";
  /**
   * @maxItems 7
   */
  scheduleDays?: number[];
  timeOfDay?: "morning" | "afternoon" | "evening" | "night";
  status?: "active" | "paused" | "archived";
}
export interface UpdateHabitOutput {
  id: string;
  name: string;
  description: string | null;
  category: string;
  color: "blue" | "cyan" | "violet" | "green" | "orange" | "pink" | "__unknown__";
  trackingType: "check" | "number" | "duration" | "__unknown__";
  target: number;
  unit: string | null;
  scheduleType: "daily" | "weekdays" | "weekends" | "custom" | "__unknown__";
  scheduleDays: number[];
  timeOfDay: "morning" | "afternoon" | "evening" | "night" | "__unknown__";
  startDate: string;
  status: "active" | "paused" | "archived" | "__unknown__";
}
export function updateHabit(input: UpdateHabitInput): Promise<UpdateHabitOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateHabitOutput>(`/api/public/habits/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"color":{"enum":["blue","cyan","violet","green","orange","pink"]},"trackingType":{"enum":["check","number","duration"]},"scheduleType":{"enum":["daily","weekdays","weekends","custom"]},"timeOfDay":{"enum":["morning","afternoon","evening","night"]},"status":{"enum":["active","paused","archived"]}}}) as UpdateHabitOutput);
}

export interface UpdateProfileInput {
  fullName?: string | null;
  timezone?: string;
  wakeTime?: string | null;
  sleepTime?: string | null;
  /**
   * @maxItems 8
   */
  focusAreas?: string[];
  peakTime?: ("morning" | "afternoon" | "evening" | "night") | null;
  onboarded?: true;
  lifestyle?:
    | (
        | "corporate"
        | "night_shift"
        | "day_shift"
        | "rotational_shift"
        | "work_from_home"
        | "college_student"
        | "engineering_student"
        | "exam_student"
        | "freelancer"
        | "self_employed"
        | "other"
      )
    | null;
  age?: number | null;
  sex?: ("female" | "male") | null;
  heightCm?: number | null;
  weightKg?: number | null;
  targetWeightKg?: number | null;
  activityLevel?: ("sedentary" | "light" | "moderate" | "active" | "very_active") | null;
  fitnessGoal?: ("lose" | "maintain" | "muscle" | "gain" | "general") | null;
  dietPreference?: ("vegetarian" | "vegan" | "non_vegetarian" | "mixed") | null;
  allergies?: string | null;
}
export interface UpdateProfileOutput {
  fullName: string | null;
  timezone: string;
  wakeTime: string | null;
  sleepTime: string | null;
  focusAreas: string[];
  peakTime: ("morning" | "afternoon" | "evening" | "night" | "__unknown__") | null;
  onboardedAt: string | null;
  lifestyle:
    | (
        | "corporate"
        | "night_shift"
        | "day_shift"
        | "rotational_shift"
        | "work_from_home"
        | "college_student"
        | "engineering_student"
        | "exam_student"
        | "freelancer"
        | "self_employed"
        | "other"
        | "__unknown__"
      )
    | null;
  age: number | null;
  sex: ("female" | "male" | "__unknown__") | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  activityLevel: ("sedentary" | "light" | "moderate" | "active" | "very_active" | "__unknown__") | null;
  fitnessGoal: ("lose" | "maintain" | "muscle" | "gain" | "general" | "__unknown__") | null;
  dietPreference: ("vegetarian" | "vegan" | "non_vegetarian" | "mixed" | "__unknown__") | null;
  allergies: string | null;
}
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input).then((data) => _knownEnums(data, {"props":{"peakTime":{"anyOf":{"string":{"enum":["morning","afternoon","evening","night"]}}},"lifestyle":{"anyOf":{"string":{"enum":["corporate","night_shift","day_shift","rotational_shift","work_from_home","college_student","engineering_student","exam_student","freelancer","self_employed","other"]}}},"sex":{"anyOf":{"string":{"enum":["female","male"]}}},"activityLevel":{"anyOf":{"string":{"enum":["sedentary","light","moderate","active","very_active"]}}},"fitnessGoal":{"anyOf":{"string":{"enum":["lose","maintain","muscle","gain","general"]}}},"dietPreference":{"anyOf":{"string":{"enum":["vegetarian","vegan","non_vegetarian","mixed"]}}}}}) as UpdateProfileOutput);
}
