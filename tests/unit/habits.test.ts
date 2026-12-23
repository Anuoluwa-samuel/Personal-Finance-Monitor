import { describe, expect, it } from "vitest";
import { habits } from "@/server/domain/habits";

const set = (...d: string[]) => new Set(d);

describe("habits", () => {
  it("counts days in a row, not broken by today being empty so far", () => {
    const days = set("2026-11-30", "2026-12-01", "2026-12-02");
    expect(habits("2026-12-03", "2026-11-30", days, days).streak).toBe(3);
    expect(habits("2026-12-02", "2026-11-30", days, days).streak).toBe(3);
    expect(habits("2026-12-04", "2026-11-30", days, days).streak).toBe(0);
  });
  it("counts finished days this month without spending, from the first entry", () => {
    expect(habits("2026-12-06", "2026-11-01", set(), set("2026-12-02", "2026-12-06")).noSpendDays).toBe(4);
    expect(habits("2026-12-06", "2026-12-04", set("2026-12-04"), set("2026-12-04")).noSpendDays).toBe(1);
    expect(habits("2026-12-06", null, set(), set())).toEqual({ streak: 0, noSpendDays: 0 });
  });
});
