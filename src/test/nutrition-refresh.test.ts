import { expect, it, vi } from "vitest";

import { refreshNutrition, subscribeNutritionRefresh } from "../../expo/lib/nutrition-refresh";

it("notifies the active nutrition screen after Undo and stops after it leaves", () => {
  const reload = vi.fn();
  const unsubscribe = subscribeNutritionRefresh(reload);
  refreshNutrition();
  expect(reload).toHaveBeenCalledTimes(1);
  unsubscribe();
  refreshNutrition();
  expect(reload).toHaveBeenCalledTimes(1);
});