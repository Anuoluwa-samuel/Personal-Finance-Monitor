import { describe, expect, it } from "vitest";
import { safeToSpendToday } from "@/server/domain/budget-rules";

describe("safeToSpendToday", () => {
  it("shares what is left over the days left", () => {
    expect(safeToSpendToday(30_000n, 0n, 0n, 30)).toBe(1_000n);
  });
  it("drops by exactly what is spent today", () => {
    expect(safeToSpendToday(30_000n, 400n, 400n, 30)).toBe(600n);
  });
  it("is nothing once today's share or the month is used up", () => {
    expect(safeToSpendToday(30_000n, 5_000n, 5_000n, 30)).toBe(0n);
    expect(safeToSpendToday(30_000n, 31_000n, 0n, 10)).toBe(0n);
  });
  it("is all that is left on the last day", () => {
    expect(safeToSpendToday(30_000n, 29_000n, 200n, 1)).toBe(1_000n);
  });
});
