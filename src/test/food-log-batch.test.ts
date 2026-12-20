import { createClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";

import type { Database } from "../integrations/supabase/types";
import { FoodLogBatch, saveFoodLogBatch } from "../lib/food-log-batch.server";

const input = {
  date: "2026-12-20",
  meal: "first_meal" as const,
  items: [1, 2, 3].map((n) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`,
    foodId: "00000000-0000-4000-8000-000000000009",
    servings: n / 2,
  })),
};

it("saves all meal foods in one request and retries with the same IDs without duplicates", async () => {
  const fetch = vi.fn(async () => new Response(null, { status: 201 }));
  const db = createClient<Database>("https://example.test", "test-key", { global: { fetch } });
  const result = await saveFoodLogBatch(db, FoodLogBatch.parse(input));
  expect(fetch).toHaveBeenCalledTimes(1);
  const first = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(first[1].body))).toHaveLength(3);
  expect(new Headers(first[1].headers).get("Prefer")).toContain("resolution=ignore-duplicates");
  expect(result.ids).toEqual(input.items.map((item) => item.id));
  await saveFoodLogBatch(db, input);
  const second = fetch.mock.calls[1] as unknown as [string, RequestInit];
  expect(second[1].body).toEqual(first[1].body);
});

it("reports a failed whole-meal statement instead of claiming success", async () => {
  const fetch = vi.fn(async () =>
    Response.json({ message: "foreign key violation", code: "23503" }, { status: 409 }),
  );
  const db = createClient<Database>("https://example.test", "test-key", { global: { fetch } });
  await expect(saveFoodLogBatch(db, input)).rejects.toMatchObject({ code: "23503" });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("bounds a batch and rejects duplicate entry IDs and invalid portions", () => {
  expect(FoodLogBatch.safeParse({ ...input, items: [] }).success).toBe(false);
  expect(FoodLogBatch.safeParse({ ...input, items: Array(21).fill(input.items[0]) }).success).toBe(
    false,
  );
  expect(
    FoodLogBatch.safeParse({ ...input, items: [input.items[0], input.items[0]] }).success,
  ).toBe(false);
  for (const servings of [0, -1, 51]) {
    expect(
      FoodLogBatch.safeParse({ ...input, items: [{ ...input.items[0], servings }] }).success,
    ).toBe(false);
  }
});
