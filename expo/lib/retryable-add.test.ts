import { expect, test } from "bun:test";
import { RetryableAdds } from "./retryable-add";

test("a lost water reply keeps the same id and amount on retry", () => {
  const adds = new RetryableAdds<{ id: string; ml: number }>();
  expect(adds.begin("today:250", () => ({ id: "first", ml: 250 }))).toEqual({ id: "first", ml: 250 });
  adds.complete("today:250", false);
  expect(adds.begin("today:250", () => ({ id: "duplicate", ml: 250 }))).toEqual({ id: "first", ml: 250 });
});

test("a failed set remains available and overlapping retries do not write twice", () => {
  const adds = new RetryableAdds<{ id: string; reps: number }>();
  const set = { id: "set", reps: 8 };
  expect(adds.begin("set", () => set)).toEqual(set);
  expect(adds.begin("set", () => ({ id: "duplicate", reps: 8 }))).toBeNull();
  adds.complete("set", false);
  expect(adds.values()).toEqual([set]);
  expect(adds.begin("set", () => ({ id: "duplicate", reps: 8 }))).toEqual(set);
  adds.complete("set", true);
  expect(adds.values()).toEqual([]);
});

test("a confirmed water addition allows a new glass with a new id", () => {
  const adds = new RetryableAdds<string>();
  adds.begin("250", () => "first");
  adds.complete("250", true);
  expect(adds.begin("250", () => "second")).toBe("second");
});