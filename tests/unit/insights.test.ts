import { describe, expect, it } from "vitest";
import { insights, type Expense } from "@/server/domain/insights";

const e = (day: string, category: string, amount: number): Expense => ({ day, category, amount: BigInt(amount) });
const money = (n: bigint) => `N${n}`;

describe("insights", () => {
  it("says nothing without spending", () => {
    expect(insights("2026-12-10", [], [e("2026-11-01", "Food", 100)], money)).toEqual([]);
  });
  it("names the top category and the change from last month", () => {
    expect(insights("2026-12-10", [e("2026-12-01", "Food", 300), e("2026-12-02", "Transport", 100)], [e("2026-11-02", "Food", 200)], money)).toEqual([
      "Food takes the most: N300, 75% of your spending this month.",
      "Food is up 50% compared with the same days last month.",
    ]);
  });
  it("notices weekends and the biggest expense once there is enough to go on", () => {
    // 5 and 6 December 2026 are a Saturday and Sunday.
    const now = [e("2026-12-05", "Fun", 4000), e("2026-12-06", "Fun", 4000), e("2026-12-01", "Food", 100), e("2026-12-02", "Food", 100), e("2026-12-03", "Food", 100)];
    const out = insights("2026-12-07", now, [], money);
    expect(out).toContain("You spend more at weekends: N4000 a day, against N60 on weekdays.");
    expect(out).toContain("Your biggest single expense was N4000 on Fun.");
  });
});
