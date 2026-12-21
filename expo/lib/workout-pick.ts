// Carries the exercise chosen on the picker screen back to the open workout. A local signal only; nothing is stored.
type Listener = (exerciseId: string) => void;
const listeners = new Set<Listener>();

export function subscribeExercisePick(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function pickExercise(exerciseId: string): void {
  for (const listener of listeners) listener(exerciseId);
}
