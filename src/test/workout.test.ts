import { describe, expect, it } from "vitest";

import { bestSet, estimateOneRepMax, volumeOf, weekDates } from "@/lib/workout";

describe("workout figures", () => {
  it("adds up reps times weight and ignores bodyweight sets", () => {
    expect(
      volumeOf([
        { reps: 8, weightKg: 60 },
        { reps: 6, weightKg: 62.5 },
        { reps: 12, weightKg: null },
      ]),
    ).toBe(855);
    expect(volumeOf([])).toBe(0);
  });
  it("picks the heaviest set, then the most reps", () => {
    expect(
      bestSet([
        { reps: 10, weightKg: 50 },
        { reps: 3, weightKg: 70 },
        { reps: 5, weightKg: 70 },
      ]),
    ).toEqual({ reps: 5, weightKg: 70 });
    expect(
      bestSet([
        { reps: 12, weightKg: null },
        { reps: 20, weightKg: null },
      ]),
    ).toEqual({ reps: 20, weightKg: null });
    expect(
      bestSet([
        { reps: 30, weightKg: null },
        { reps: 1, weightKg: 5 },
      ]),
    ).toEqual({ reps: 1, weightKg: 5 });
    expect(bestSet([])).toBeNull();
  });
  it("estimates a one-rep maximum with Epley for 1 to 10 reps only", () => {
    expect(estimateOneRepMax({ reps: 5, weightKg: 100 })).toBe(116.7);
    expect(estimateOneRepMax({ reps: 1, weightKg: 100 })).toBe(100);
    expect(estimateOneRepMax({ reps: 12, weightKg: 100 })).toBeNull();
    expect(estimateOneRepMax({ reps: 8, weightKg: null })).toBeNull();
  });
  it("gives the Monday-to-Sunday week of a date", () => {
    expect(weekDates("2026-12-20")).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
    expect(weekDates("2026-12-21")[0]).toBe("2026-12-21");
  });
});
