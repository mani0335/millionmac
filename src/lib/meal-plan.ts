// MILLIONmac meal plan by shift. Pure functions: which meals a day holds for a lifestyle, when they fall between
// waking and sleeping, and which library foods suit each. Amounts always come from the stored food values.

export type MealKind = "first" | "main" | "light" | "snack";
export type MealKey =
  | "breakfast"
  | "first_meal"
  | "lunch"
  | "snack"
  | "pre_workout"
  | "post_workout"
  | "dinner"
  | "shift_meal";
export type DayPattern = "night" | "rotating" | "work" | "study" | "home";

export interface SlotTemplate {
  key: string;
  label: string;
  /** The meal a logged food is filed under. */
  meal: MealKey;
  kind: MealKind;
  /** Where the meal falls between waking (0) and sleeping (1). */
  at: number;
  /** Share of the day's calories, in percent. A pattern's shares add up to 100. */
  share: number;
  tip: string;
}

const NIGHT: SlotTemplate[] = [
  {
    key: "first",
    label: "First meal after waking",
    meal: "first_meal",
    kind: "first",
    at: 0.05,
    share: 25,
    tip: "Start with protein and slow carbs so your energy lasts into the shift.",
  },
  {
    key: "pre_shift",
    label: "Main meal before your shift",
    meal: "lunch",
    kind: "main",
    at: 0.25,
    share: 30,
    tip: "Make this your biggest meal: it is easier to digest before the shift than in the middle of the night.",
  },
  {
    key: "shift",
    label: "Shift-time meal",
    meal: "shift_meal",
    kind: "light",
    at: 0.5,
    share: 20,
    tip: "Keep it light and low in oil and sugar, so it does not make you sleepy.",
  },
  {
    key: "snack",
    label: "Late-shift snack",
    meal: "snack",
    kind: "snack",
    at: 0.72,
    share: 10,
    tip: "Fruit, nuts or curd keep you going better than tea and biscuits.",
  },
  {
    key: "last",
    label: "Light meal before sleep",
    meal: "dinner",
    kind: "light",
    at: 0.9,
    share: 15,
    tip: "Eat small and finish about an hour before bed so you sleep well.",
  },
];

const day = (first: string, lunch: string, lunchTip: string, snack: string): SlotTemplate[] => [
  {
    key: "first",
    label: first,
    meal: "breakfast",
    kind: "first",
    at: 0.06,
    share: 25,
    tip: "Eat within about an hour of waking, with some protein.",
  },
  { key: "lunch", label: lunch, meal: "lunch", kind: "main", at: 0.38, share: 30, tip: lunchTip },
  {
    key: "snack",
    label: snack,
    meal: "snack",
    kind: "snack",
    at: 0.62,
    share: 15,
    tip: "A planned snack stops the evening slump and late junk food.",
  },
  {
    key: "dinner",
    label: "Dinner",
    meal: "dinner",
    kind: "main",
    at: 0.83,
    share: 30,
    tip: "Finish two to three hours before bed, with plenty of vegetables.",
  },
];

export const PATTERNS: Record<DayPattern, SlotTemplate[]> = {
  night: NIGHT,
  rotating: NIGHT.map((s) =>
    s.key === "first"
      ? {
          ...s,
          tip: "On every rotation, eat your first meal soon after you wake, whatever the clock says.",
        }
      : s,
  ),
  work: day(
    "Breakfast before work",
    "Lunch at work",
    "A balanced plate of protein, grains and vegetables keeps the afternoon steady.",
    "Evening snack",
  ),
  study: day(
    "Breakfast before class",
    "Lunch between classes",
    "Carry or pick a proper meal: grains, protein and vegetables help you concentrate.",
    "Study snack",
  ),
  home: day(
    "Breakfast",
    "Lunch",
    "A balanced plate of protein, grains and vegetables keeps the afternoon steady.",
    "Evening snack",
  ),
};

/** Default wake and sleep times used only until the person sets their own. */
export const DEFAULT_TIMES: Record<DayPattern, { wake: string; sleep: string }> = {
  night: { wake: "15:00", sleep: "07:00" },
  rotating: { wake: "15:00", sleep: "07:00" },
  work: { wake: "07:00", sleep: "23:00" },
  study: { wake: "07:00", sleep: "23:00" },
  home: { wake: "07:00", sleep: "23:00" },
};

export function patternFor(lifestyle: string | null): DayPattern {
  switch (lifestyle) {
    case "night_shift":
      return "night";
    case "rotational_shift":
      return "rotating";
    case "corporate":
    case "day_shift":
      return "work";
    case "college_student":
    case "engineering_student":
    case "exam_student":
      return "study";
    default:
      return "home";
  }
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const two = (n: number) => String(n).padStart(2, "0");

/** Clock time a share of the way from waking to sleeping, rounded to 15 minutes. Handles days that cross midnight. */
export function timeBetween(wake: string, sleep: string, at: number): string {
  const start = minutesOf(wake);
  let awake = (minutesOf(sleep) - start + 1440) % 1440;
  if (awake === 0) awake = 960;
  const t = (Math.round((start + awake * at) / 15) * 15) % 1440;
  return `${two(Math.floor(t / 60))}:${two(t % 60)}`;
}

export interface MealIdeaTemplate {
  key: string;
  name: string;
  kind: MealKind;
  items: { slug: string; servings: number }[];
}

/** Meals built only from foods in the library. Servings are starting amounts, scaled to the person's target. */
export const MEAL_IDEAS: MealIdeaTemplate[] = [
  {
    key: "oats-milk-banana",
    name: "Oats with milk and banana",
    kind: "first",
    items: [
      { slug: "oats", servings: 1 },
      { slug: "milk", servings: 1 },
      { slug: "banana", servings: 1 },
    ],
  },
  {
    key: "eggs-toast-orange",
    name: "Boiled eggs, toast and an orange",
    kind: "first",
    items: [
      { slug: "egg", servings: 2 },
      { slug: "whole-wheat-bread", servings: 2 },
      { slug: "orange", servings: 1 },
    ],
  },
  {
    key: "pb-toast-banana",
    name: "Peanut butter toast with banana",
    kind: "first",
    items: [
      { slug: "whole-wheat-bread", servings: 2 },
      { slug: "peanut-butter", servings: 1 },
      { slug: "banana", servings: 1 },
    ],
  },
  {
    key: "curd-mango-almonds",
    name: "Curd with mango and almonds",
    kind: "first",
    items: [
      { slug: "curd", servings: 1 },
      { slug: "mango", servings: 1 },
      { slug: "almonds", servings: 1 },
    ],
  },
  {
    key: "oats-pb-apple",
    name: "Oats with peanut butter and apple",
    kind: "first",
    items: [
      { slug: "oats", servings: 1 },
      { slug: "peanut-butter", servings: 1 },
      { slug: "apple", servings: 1 },
    ],
  },

  {
    key: "chapati-dal-curd",
    name: "Chapati, dal and curd with salad",
    kind: "main",
    items: [
      { slug: "chapati", servings: 2 },
      { slug: "lentils", servings: 1 },
      { slug: "curd", servings: 0.5 },
      { slug: "cucumber", servings: 1 },
      { slug: "tomato", servings: 1 },
    ],
  },
  {
    key: "rice-rajma",
    name: "Rice and rajma with salad",
    kind: "main",
    items: [
      { slug: "white-rice", servings: 1 },
      { slug: "kidney-beans", servings: 1.5 },
      { slug: "cucumber", servings: 1 },
      { slug: "carrot", servings: 1 },
    ],
  },
  {
    key: "chana-chapati",
    name: "Chana with chapati",
    kind: "main",
    items: [
      { slug: "chickpeas", servings: 1 },
      { slug: "chapati", servings: 2 },
      { slug: "tomato", servings: 1 },
      { slug: "ghee", servings: 1 },
    ],
  },
  {
    key: "tofu-rice-broccoli",
    name: "Tofu, brown rice and broccoli",
    kind: "main",
    items: [
      { slug: "tofu", servings: 1 },
      { slug: "brown-rice", servings: 1.5 },
      { slug: "broccoli", servings: 1 },
    ],
  },
  {
    key: "chicken-rice-broccoli",
    name: "Chicken, rice and broccoli",
    kind: "main",
    items: [
      { slug: "chicken-breast", servings: 1 },
      { slug: "white-rice", servings: 1 },
      { slug: "broccoli", servings: 1 },
      { slug: "olive-oil", servings: 0.5 },
    ],
  },
  {
    key: "salmon-sweet-potato",
    name: "Salmon, sweet potato and spinach",
    kind: "main",
    items: [
      { slug: "salmon", servings: 1 },
      { slug: "sweet-potato", servings: 1 },
      { slug: "spinach", servings: 2 },
      { slug: "olive-oil", servings: 0.5 },
    ],
  },

  {
    key: "moong-chapati",
    name: "Moong with chapati and cucumber",
    kind: "light",
    items: [
      { slug: "mung-beans", servings: 1 },
      { slug: "chapati", servings: 1 },
      { slug: "cucumber", servings: 1 },
    ],
  },
  {
    key: "curd-rice",
    name: "Curd rice with cucumber",
    kind: "light",
    items: [
      { slug: "curd", servings: 1 },
      { slug: "white-rice", servings: 0.5 },
      { slug: "cucumber", servings: 1 },
    ],
  },
  {
    key: "tofu-vegetables",
    name: "Tofu with spinach and carrot",
    kind: "light",
    items: [
      { slug: "tofu", servings: 1 },
      { slug: "spinach", servings: 1 },
      { slug: "carrot", servings: 1 },
    ],
  },
  {
    key: "egg-toast-tomato",
    name: "Eggs on toast with tomato",
    kind: "light",
    items: [
      { slug: "egg", servings: 2 },
      { slug: "whole-wheat-bread", servings: 1 },
      { slug: "tomato", servings: 1 },
    ],
  },
  {
    key: "chicken-vegetables",
    name: "Chicken with broccoli and carrot",
    kind: "light",
    items: [
      { slug: "chicken-breast", servings: 1 },
      { slug: "broccoli", servings: 1 },
      { slug: "carrot", servings: 1 },
    ],
  },

  {
    key: "banana-peanuts",
    name: "Banana and roasted peanuts",
    kind: "snack",
    items: [
      { slug: "banana", servings: 1 },
      { slug: "peanuts", servings: 1 },
    ],
  },
  {
    key: "apple-almonds",
    name: "Apple and almonds",
    kind: "snack",
    items: [
      { slug: "apple", servings: 1 },
      { slug: "almonds", servings: 1 },
    ],
  },
  {
    key: "yogurt-orange",
    name: "Greek yogurt and an orange",
    kind: "snack",
    items: [
      { slug: "greek-yogurt", servings: 1 },
      { slug: "orange", servings: 1 },
    ],
  },
  {
    key: "chana-cucumber",
    name: "Boiled chana with cucumber",
    kind: "snack",
    items: [
      { slug: "chickpeas", servings: 0.5 },
      { slug: "cucumber", servings: 1 },
    ],
  },
  {
    key: "eggs-carrot",
    name: "Boiled eggs and a carrot",
    kind: "snack",
    items: [
      { slug: "egg", servings: 2 },
      { slug: "carrot", servings: 1 },
    ],
  },
];

/** Which kinds of meal each food in the library is suggested for, from the ideas above. */
export const SUITS: Record<string, MealKind[]> = (() => {
  const order: MealKind[] = ["first", "main", "light", "snack"];
  const map: Record<string, MealKind[]> = {};
  for (const idea of MEAL_IDEAS) {
    for (const item of idea.items) {
      const kinds = (map[item.slug] ??= []);
      if (!kinds.includes(idea.kind)) kinds.push(idea.kind);
    }
  }
  for (const kinds of Object.values(map)) kinds.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return map;
})();

export function suitsOf(slug: string): MealKind[] {
  return SUITS[slug] ?? [];
}

/** Whether a food fits the diet a person follows. Mixed, non-vegetarian and unset diets fit everything. */
export function fitsDiet(foodDiet: string, preference: string | null): boolean {
  if (preference === "vegan") return foodDiet === "vegan";
  if (preference === "vegetarian") return foodDiet === "vegan" || foodDiet === "vegetarian";
  return true;
}

/**
 * Servings scaled toward a calorie target, in half servings. The meal is never scaled below half or above double
 * its starting amounts, so a suggestion stays a normal plate.
 */
export function scaleServings(
  base: number,
  ideaCalories: number,
  targetCalories: number | null,
): number {
  if (targetCalories === null || ideaCalories <= 0) return base;
  const factor = Math.min(2, Math.max(0.5, targetCalories / ideaCalories));
  return Math.max(0.5, Math.round(base * factor * 2) / 2);
}

export interface PlannedSlot extends SlotTemplate {
  time: string;
  targetCalories: number | null;
}

/** The day's meals in order, with a clock time and, when a daily target exists, a calorie share each. */
export function planDay(
  lifestyle: string | null,
  wakeTime: string | null,
  sleepTime: string | null,
  dailyCalories: number | null,
): {
  pattern: DayPattern;
  wakeTime: string;
  sleepTime: string;
  timesAssumed: boolean;
  slots: PlannedSlot[];
} {
  const pattern = patternFor(lifestyle);
  const wake = wakeTime ?? DEFAULT_TIMES[pattern].wake;
  const sleep = sleepTime ?? DEFAULT_TIMES[pattern].sleep;
  return {
    pattern,
    wakeTime: wake,
    sleepTime: sleep,
    timesAssumed: wakeTime === null || sleepTime === null,
    slots: PATTERNS[pattern].map((s) => ({
      ...s,
      time: timeBetween(wake, sleep, s.at),
      targetCalories:
        dailyCalories === null ? null : Math.round((dailyCalories * s.share) / 100 / 10) * 10,
    })),
  };
}
