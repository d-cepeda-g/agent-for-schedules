import { describe, expect, it } from "vitest";
import { runWithConcurrency } from "./async-concurrency";

describe("runWithConcurrency", () => {
  it("limits active workers and preserves result order", async () => {
    let active = 0;
    let maxActive = 0;

    const result = await runWithConcurrency([1, 2, 3, 4, 5], 2, async (value) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return value * 10;
    });

    expect(maxActive).toBe(2);
    expect(result).toEqual([10, 20, 30, 40, 50]);
  });

  it("normalizes invalid concurrency to one worker", async () => {
    let active = 0;
    let maxActive = 0;

    await runWithConcurrency([1, 2, 3], Number.NaN, async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active -= 1;
    });

    expect(maxActive).toBe(1);
  });
});
