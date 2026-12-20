import { z } from "zod/v4";

export const ExerciseCategory = z.enum(["upper", "lower", "core", "full"]);
export const ExerciseDifficulty = z.enum(["beginner", "intermediate", "advanced"]);

export const Exercise = z.object({
  id: z.uuid(),
  /** Stable key of the exercise; the phone ships an illustration for each key it knows. */
  slug: z.string(),
  name: z.string(),
  category: ExerciseCategory,
  equipment: z.string(),
  difficulty: ExerciseDifficulty,
  /** Muscle names ready to show, main movers first. */
  primaryMuscles: z.array(z.string()),
});

export const ExerciseDetail = Exercise.extend({
  secondaryMuscles: z.array(z.string()),
  summary: z.string(),
  steps: z.array(z.string()),
  cues: z.array(z.string()),
  mistakes: z.array(z.string()),
  easier: z.string(),
  harder: z.string(),
});

export const EXERCISE_COLUMNS =
  "id, slug, name, category, equipment, difficulty, primary_muscles" as const;
export const EXERCISE_DETAIL_COLUMNS =
  `${EXERCISE_COLUMNS}, secondary_muscles, summary, steps, cues, mistakes, easier, harder` as const;

const MUSCLES: Record<string, string> = {
  chest: "Chest",
  shoulders: "Shoulders",
  triceps: "Triceps",
  biceps: "Biceps",
  forearms: "Forearms",
  lats: "Lats",
  upper_back: "Upper back",
  lower_back: "Lower back",
  abs: "Abs",
  obliques: "Obliques",
  glutes: "Glutes",
  quads: "Quads",
  hamstrings: "Hamstrings",
  calves: "Calves",
  hip_flexors: "Hip flexors",
};

export const muscleNames = (keys: string[]) => keys.map((k) => MUSCLES[k] ?? k.replace(/_/g, " "));

export const toExercise = (row: {
  id: string;
  slug: string;
  name: string;
  category: string;
  equipment: string;
  difficulty: string;
  primary_muscles: string[];
}): z.infer<typeof Exercise> => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  category: row.category as z.infer<typeof ExerciseCategory>,
  equipment: row.equipment,
  difficulty: row.difficulty as z.infer<typeof ExerciseDifficulty>,
  primaryMuscles: muscleNames(row.primary_muscles),
});
