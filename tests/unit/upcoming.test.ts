import { describe, expect, it } from "vitest";
import { projectBalance, type Due } from "@/server/domain/upcoming";

const due = (date: string, kind: "in" | "out", amount: number): Due => ({ date, kind, amount: BigInt(amount), label: `${kind} ${amount}`, source: "recurring" });

describe("projectBalance", () => {
  it("runs the balance in date order, money out before money in on a day", () => {
    const p = projectBalance(100n, [due("2026-12-10", "in", 500), due("2026-12-10", "out", 150), due("2026-12-01", "out", 40)]);
    expect(p.items.map((i) => i.after)).toEqual([60n, -90n, 410n]);
    expect(p).toMatchObject({ shortOn: "2026-12-10", out: 190n, in: 500n });
  });
  it("has no shortfall when covered", () => {
    expect(projectBalance(100n, [due("2026-12-01", "out", 100)]).shortOn).toBeNull();
  });
});
