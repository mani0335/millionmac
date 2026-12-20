// Illustrations of the exercises in the library, shipped with the app so they show on every phone and offline.

const art: Record<string, number> = {
  "push-up": require("../assets/exercises/push-up.jpg"),
  "bench-press": require("../assets/exercises/bench-press.jpg"),
  "shoulder-press": require("../assets/exercises/shoulder-press.jpg"),
  "pull-up": require("../assets/exercises/pull-up.jpg"),
  "bent-over-row": require("../assets/exercises/bent-over-row.jpg"),
  "lat-pulldown": require("../assets/exercises/lat-pulldown.jpg"),
  "biceps-curl": require("../assets/exercises/biceps-curl.jpg"),
  "back-squat": require("../assets/exercises/back-squat.jpg"),
  "goblet-squat": require("../assets/exercises/goblet-squat.jpg"),
  "lunge": require("../assets/exercises/lunge.jpg"),
  "romanian-deadlift": require("../assets/exercises/romanian-deadlift.jpg"),
  "glute-bridge": require("../assets/exercises/glute-bridge.jpg"),
  "calf-raise": require("../assets/exercises/calf-raise.jpg"),
  "plank": require("../assets/exercises/plank.jpg"),
  "crunch": require("../assets/exercises/crunch.jpg"),
  "russian-twist": require("../assets/exercises/russian-twist.jpg"),
  "deadlift": require("../assets/exercises/deadlift.jpg"),
  "burpee": require("../assets/exercises/burpee.jpg"),
  "kettlebell-swing": require("../assets/exercises/kettlebell-swing.jpg"),
  "mountain-climber": require("../assets/exercises/mountain-climber.jpg"),
};

/** The bundled illustration for an exercise, or undefined for one this version of the app does not know. */
export function exerciseArt(slug: string): number | undefined {
  return art[slug];
}
