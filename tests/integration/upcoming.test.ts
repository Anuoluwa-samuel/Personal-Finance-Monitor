import { afterAll, describe, expect, it } from "vitest";
import { createDebt } from "@/server/debts";
import { createRule } from "@/server/recurring";
import { getUpcoming } from "@/server/upcoming";
import { createTestUser, deleteTestUsers, systemCategoryId } from "../support/db";

const users: string[] = [];
afterAll(() => deleteTestUsers(users));

describe("upcoming bills", () => {
  it("lists waiting and coming recurring items and dated debts within 30 days", async () => {
    const user = await createTestUser();
    users.push(user);
    await createRule(user, { kind: "expense", amount: "100", description: "Data", categoryId: await systemCategoryId("expense", "Transport"), frequency: "weekly", intervalCount: 1, startDate: "2026-12-01" } as never);
    await createDebt(user, { direction: "i_owe", person: "Ada", amount: "50", debtDate: "2026-12-01", dueDate: "2026-12-12" });
    await createDebt(user, { direction: "i_owe", person: "Far", amount: "50", debtDate: "2026-12-01", dueDate: "2027-06-01" });
    const u = await getUpcoming(user, new Date("2026-12-10T12:00:00Z"));
    expect(u.items.map((i) => `${i.date} ${i.label}`)).toEqual([
      "2026-12-01 Data", "2026-12-08 Data", "2026-12-12 Repay Ada", "2026-12-15 Data", "2026-12-22 Data", "2026-12-29 Data", "2027-01-05 Data",
    ]);
    expect(u).toMatchObject({ out: "650.00", shortOn: "2026-12-01" });
  });
});
