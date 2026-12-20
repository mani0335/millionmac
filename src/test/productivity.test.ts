import { describe, expect, it } from "vitest";

import { isScheduled, streaks, summarizeDay } from "@/lib/productivity";

const base = { scheduleDays: [], startDate: "2026-01-01", status: "active" as const };

describe("daily habit completion", () => {
  it("is completed scheduled habits / total scheduled habits x 100", () => {
    const statuses = [...Array(17).fill("completed"), "in_progress", null, null, "skipped"];
    expect(summarizeDay(statuses).percent).toBe(81); // 17 of 21
    expect(summarizeDay(["completed", "completed", null, null]).percent).toBe(50);
  });
  it("does not treat a skipped habit as completed", () => {
    const s = summarizeDay(["completed", "skipped"]);
    expect(s.completed).toBe(1);
    expect(s.skipped).toBe(1);
    expect(s.percent).toBe(50);
  });
  it("shows no percentage on a day with nothing scheduled", () => {
    expect(summarizeDay([]).percent).toBeNull();
  });
});

describe("schedules", () => {
  it("does not schedule weekday habits on weekends", () => {
    const h = { ...base, scheduleType: "weekdays" as const };
    expect(isScheduled(h, "2026-12-18")).toBe(true); // Friday
    expect(isScheduled(h, "2026-12-20")).toBe(false); // Sunday
  });
  it("uses custom days, start date and paused state", () => {
    const h = { ...base, scheduleType: "custom" as const, scheduleDays: [0] };
    expect(isScheduled(h, "2026-12-20")).toBe(true);
    expect(isScheduled(h, "2026-12-21")).toBe(false);
    expect(isScheduled({ ...h, startDate: "2026-12-25" }, "2026-12-20")).toBe(false);
    expect(isScheduled({ ...h, status: "paused" }, "2026-12-20")).toBe(false);
  });
});

describe("streaks", () => {
  it("does not count unscheduled days as missed days", () => {
    const days = [
      { scheduled: 2, completed: 2 },
      { scheduled: 0, completed: 0 },
      { scheduled: 2, completed: 2 },
      { scheduled: 2, completed: 1 }, // today, unfinished
    ];
    expect(streaks(days)).toEqual({ current: 2, longest: 2 });
  });
  it("breaks on a past day that was not fully completed", () => {
    const days = [
      { scheduled: 1, completed: 1 },
      { scheduled: 1, completed: 1 },
      { scheduled: 1, completed: 0 },
      { scheduled: 1, completed: 1 },
    ];
    expect(streaks(days)).toEqual({ current: 1, longest: 2 });
  });
});
