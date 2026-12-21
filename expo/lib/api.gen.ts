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
    suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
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
  return api.post<AddFoodLogOutput>(`/api/public/food-logs`, input).then((data) => _knownEnums(data, {"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}}}) as AddFoodLogOutput);
}

export interface AddFoodLogsInput {
  date: string;
  meal: "breakfast" | "first_meal" | "lunch" | "snack" | "pre_workout" | "post_workout" | "dinner" | "shift_meal";
  /**
   * @minItems 1
   * @maxItems 20
   */
  items: {
    id: string;
    foodId: string;
    servings: number;
  }[];
}
export interface AddFoodLogsOutput {
  ids: string[];
}
export function addFoodLogs(input: AddFoodLogsInput): Promise<AddFoodLogsOutput> {
  return api.post<AddFoodLogsOutput>(`/api/public/food-log-batch`, input);
}

export interface AddWaterInput {
  id: string;
  date: string;
  ml: number;
}
export interface AddWaterOutput {
  id: string;
}
export function addWater(input: AddWaterInput): Promise<AddWaterOutput> {
  return api.post<AddWaterOutput>(`/api/public/water`, input);
}

export interface AddWorkoutSetInput {
  id: string;
  workoutId: string;
  exerciseId: string;
  reps: number;
  weightKg: number | null;
}
export interface AddWorkoutSetOutput {
  id: string;
  exerciseId: string;
  reps: number;
  weightKg: number | null;
}
export function addWorkoutSet(input: AddWorkoutSetInput): Promise<AddWorkoutSetOutput> {
  return api.post<AddWorkoutSetOutput>(`/api/public/workout-sets`, input);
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

export interface CreateWorkoutInput {
  id: string;
  date: string;
  name: string;
  planId?: string;
}
export interface CreateWorkoutOutput {
  id: string;
  date: string;
  name: string;
  planId: string | null;
  finished: boolean;
  setCount: number;
  exerciseCount: number;
  volumeKg: number;
}
export function createWorkout(input: CreateWorkoutInput): Promise<CreateWorkoutOutput> {
  return api.post<CreateWorkoutOutput>(`/api/public/workouts`, input);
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

export interface DeleteFoodLogsInput {
  /**
   * @minItems 1
   * @maxItems 20
   */
  ids: string[];
}
export interface DeleteFoodLogsOutput {
  ok: boolean;
}
export function deleteFoodLogs(input: DeleteFoodLogsInput): Promise<DeleteFoodLogsOutput> {
  return api.delete<DeleteFoodLogsOutput>(`/api/public/food-log-batch` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface DeleteWaterInput {
  id: string;
}
export interface DeleteWaterOutput {
  ok: boolean;
}
export function deleteWater(input: DeleteWaterInput): Promise<DeleteWaterOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteWaterOutput>(`/api/public/water/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteWorkoutInput {
  id: string;
}
export interface DeleteWorkoutOutput {
  ok: boolean;
}
export function deleteWorkout(input: DeleteWorkoutInput): Promise<DeleteWorkoutOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteWorkoutOutput>(`/api/public/workouts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteWorkoutSetInput {
  id: string;
}
export interface DeleteWorkoutSetOutput {
  ok: boolean;
}
export function deleteWorkoutSet(input: DeleteWorkoutSetInput): Promise<DeleteWorkoutSetOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteWorkoutSetOutput>(`/api/public/workout-sets/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface FinishWorkoutInput {
  id: string;
  finished: boolean;
}
export interface FinishWorkoutOutput {
  ok: boolean;
}
export function finishWorkout(input: FinishWorkoutInput): Promise<FinishWorkoutOutput> {
  const { id, ...rest } = input;
  return api.patch<FinishWorkoutOutput>(`/api/public/workouts/${encodeURIComponent(String(id))}`, rest);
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

export interface GetExerciseInput {
  id: string;
}
export interface GetExerciseOutput {
  id: string;
  slug: string;
  name: string;
  category: "upper" | "lower" | "core" | "full" | "__unknown__";
  equipment: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "__unknown__";
  primaryMuscles: string[];
  secondaryMuscles: string[];
  summary: string;
  steps: string[];
  cues: string[];
  mistakes: string[];
  easier: string;
  harder: string;
}
export function getExercise(input: GetExerciseInput): Promise<GetExerciseOutput> {
  const { id, ...rest } = input;
  return api.get<GetExerciseOutput>(`/api/public/exercises/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"category":{"enum":["upper","lower","core","full"]},"difficulty":{"enum":["beginner","intermediate","advanced"]}}}) as GetExerciseOutput);
}

export interface GetExerciseProgressInput {
  id: string;
}
export interface GetExerciseProgressOutput {
  best: {
    reps: number;
    weightKg: number | null;
    date: string;
  } | null;
  estimatedOneRepMaxKg: number | null;
  recent: {
    date: string;
    sets: {
      reps: number;
      weightKg: number | null;
    }[];
  }[];
}
export function getExerciseProgress(input: GetExerciseProgressInput): Promise<GetExerciseProgressOutput> {
  const { id, ...rest } = input;
  return api.get<GetExerciseProgressOutput>(`/api/public/exercise-progress/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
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
  suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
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
  return api.get<GetFoodOutput>(`/api/public/foods/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}) as GetFoodOutput);
}

export interface GetMealGuideInput {
  date: string;
}
export interface GetMealGuideOutput {
  pattern: "night" | "rotating" | "work" | "study" | "home" | "__unknown__";
  lifestyle: string | null;
  wakeTime: string;
  sleepTime: string;
  timesAssumed: boolean;
  dailyCalories: number | null;
  slots: {
    key: string;
    label: string;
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
    kind: "first" | "main" | "light" | "snack" | "__unknown__";
    time: string;
    targetCalories: number | null;
    tip: string;
    ideas: {
      key: string;
      name: string;
      calories: number;
      protein: number;
      items: {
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
          suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
        };
        servings: number;
        calories: number;
      }[];
    }[];
  }[];
}
export function getMealGuide(input: GetMealGuideInput): Promise<GetMealGuideOutput> {
  return api.get<GetMealGuideOutput>(`/api/public/meal-guide` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"pattern":{"enum":["night","rotating","work","study","home"]},"slots":{"items":{"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"kind":{"enum":["first","main","light","snack"]},"ideas":{"items":{"props":{"items":{"items":{"props":{"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}}}}}}}}}}}}) as GetMealGuideOutput);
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
      suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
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
  waterMl?: number;
}
export function getNutritionDay(input: GetNutritionDayInput): Promise<GetNutritionDayOutput> {
  return api.get<GetNutritionDayOutput>(`/api/public/nutrition-day` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"missing":{"items":{"enum":["age","height","weight","activity","goal"]}},"entries":{"items":{"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}}}}}}) as GetNutritionDayOutput);
}

export interface GetNutritionWeekInput {
  date: string;
}
export interface GetNutritionWeekOutput {
  days: {
    date: string;
    calories: number;
    protein: number;
    entries: number;
  }[];
}
export function getNutritionWeek(input: GetNutritionWeekInput): Promise<GetNutritionWeekOutput> {
  return api.get<GetNutritionWeekOutput>(`/api/public/nutrition-week` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface GetWorkoutInput {
  id: string;
}
export interface GetWorkoutOutput {
  id: string;
  date: string;
  name: string;
  planId: string | null;
  finished: boolean;
  setCount: number;
  exerciseCount: number;
  volumeKg: number;
  sets: {
    id: string;
    exerciseId: string;
    reps: number;
    weightKg: number | null;
  }[];
  plan: {
    exerciseId: string;
    sets: number;
    reps: string;
    restSeconds: number;
  }[];
  exercises: {
    id: string;
    slug: string;
    name: string;
    category: "upper" | "lower" | "core" | "full" | "__unknown__";
    equipment: string;
    difficulty: "beginner" | "intermediate" | "advanced" | "__unknown__";
    primaryMuscles: string[];
  }[];
}
export function getWorkout(input: GetWorkoutInput): Promise<GetWorkoutOutput> {
  const { id, ...rest } = input;
  return api.get<GetWorkoutOutput>(`/api/public/workouts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"exercises":{"items":{"props":{"category":{"enum":["upper","lower","core","full"]},"difficulty":{"enum":["beginner","intermediate","advanced"]}}}}}}) as GetWorkoutOutput);
}

export interface GetWorkoutPlanInput {
  id: string;
}
export interface GetWorkoutPlanOutput {
  id: string;
  slug: string;
  name: string;
  level: "beginner" | "intermediate" | "advanced" | "__unknown__";
  focus: string;
  minutes: number;
  summary: string;
  exerciseCount: number;
  coverSlug: string | null;
  items: {
    exercise: {
      id: string;
      slug: string;
      name: string;
      category: "upper" | "lower" | "core" | "full" | "__unknown__";
      equipment: string;
      difficulty: "beginner" | "intermediate" | "advanced" | "__unknown__";
      primaryMuscles: string[];
    };
    sets: number;
    reps: string;
    restSeconds: number;
  }[];
}
export function getWorkoutPlan(input: GetWorkoutPlanInput): Promise<GetWorkoutPlanOutput> {
  const { id, ...rest } = input;
  return api.get<GetWorkoutPlanOutput>(`/api/public/workout-plans/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"level":{"enum":["beginner","intermediate","advanced"]},"items":{"items":{"props":{"exercise":{"props":{"category":{"enum":["upper","lower","core","full"]},"difficulty":{"enum":["beginner","intermediate","advanced"]}}}}}}}}) as GetWorkoutPlanOutput);
}

export interface ListExercisesOutput {
  exercises: {
    id: string;
    slug: string;
    name: string;
    category: "upper" | "lower" | "core" | "full" | "__unknown__";
    equipment: string;
    difficulty: "beginner" | "intermediate" | "advanced" | "__unknown__";
    primaryMuscles: string[];
  }[];
}
export function listExercises(): Promise<ListExercisesOutput> {
  return api.get<ListExercisesOutput>(`/api/public/exercises`).then((data) => _knownEnums(data, {"props":{"exercises":{"items":{"props":{"category":{"enum":["upper","lower","core","full"]},"difficulty":{"enum":["beginner","intermediate","advanced"]}}}}}}) as ListExercisesOutput);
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
    suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
  }[];
}
export function listFoods(): Promise<ListFoodsOutput> {
  return api.get<ListFoodsOutput>(`/api/public/foods`).then((data) => _knownEnums(data, {"props":{"foods":{"items":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}}}}) as ListFoodsOutput);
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

export interface ListWorkoutPlansOutput {
  plans: {
    id: string;
    slug: string;
    name: string;
    level: "beginner" | "intermediate" | "advanced" | "__unknown__";
    focus: string;
    minutes: number;
    summary: string;
    exerciseCount: number;
    coverSlug: string | null;
  }[];
}
export function listWorkoutPlans(): Promise<ListWorkoutPlansOutput> {
  return api.get<ListWorkoutPlansOutput>(`/api/public/workout-plans`).then((data) => _knownEnums(data, {"props":{"plans":{"items":{"props":{"level":{"enum":["beginner","intermediate","advanced"]}}}}}}) as ListWorkoutPlansOutput);
}

export interface ListWorkoutsInput {
  date: string;
  offset?: number;
}
export interface ListWorkoutsOutput {
  week: {
    days: {
      date: string;
      workouts: number;
    }[];
    workouts: number;
    sets: number;
    volumeKg: number;
  };
  workouts: {
    id: string;
    date: string;
    name: string;
    planId: string | null;
    finished: boolean;
    setCount: number;
    exerciseCount: number;
    volumeKg: number;
  }[];
  nextOffset: number | null;
}
export function listWorkouts(input: ListWorkoutsInput): Promise<ListWorkoutsOutput> {
  return api.get<ListWorkoutsOutput>(`/api/public/workouts` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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
    suits: ("first" | "main" | "light" | "snack" | "__unknown__")[];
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
  return api.patch<UpdateFoodLogOutput>(`/api/public/food-logs/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"meal":{"enum":["breakfast","first_meal","lunch","snack","pre_workout","post_workout","dinner","shift_meal"]},"food":{"props":{"group":{"enum":["protein","carbs","fats","fruit","vegetables"]},"diet":{"enum":["vegan","vegetarian","egg","non_vegetarian"]},"suits":{"items":{"enum":["first","main","light","snack"]}}}}}}) as UpdateFoodLogOutput);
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
