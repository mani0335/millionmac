// A local invalidation signal only; persisted food records stay on Lovable Cloud.
const listeners = new Set<() => void>();

export function subscribeNutritionRefresh(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function refreshNutrition(): void {
  for (const listener of listeners) listener();
}