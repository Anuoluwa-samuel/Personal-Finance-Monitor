import { afterAll, describe, expect, it } from "vitest";
import { addRepayment, createDebt, deleteDebt, deleteRepayment, listDebts } from "@/server/debts";
import { createTestUser, deleteTestUsers } from "../support/db";

const users: string[] = [];
afterAll(() => deleteTestUsers(users));
const newUser = async () => {
  const u = await createTestUser();
  users.push(u);
  return u;
};
const loan = { direction: "owed_to_me" as const, person: "Ada", amount: "1000", debtDate: "2026-12-01" };

describe("debts", () => {
  it("tracks what is left as it is repaid, never below nothing", async () => {
    const user = await newUser();
    await createDebt(user, loan);
    const [d] = await listDebts(user);
    await addRepayment(user, d.id, { amount: "400", paidDate: "2026-12-02" });
    await expect(addRepayment(user, d.id, { amount: "601", paidDate: "2026-12-03" })).rejects.toMatchObject({ code: "VALIDATION" });
    const [after] = await listDebts(user);
    expect(after.left).toBe("600.00");
    await deleteRepayment(user, after.repayments[0].id);
    expect((await listDebts(user))[0].left).toBe("1000.00");
  });

  it("keeps one person's debts away from another's", async () => {
    const [a, b] = [await newUser(), await newUser()];
    await createDebt(a, loan);
    const [d] = await listDebts(a);
    await addRepayment(a, d.id, { amount: "1", paidDate: "2026-12-02" });
    const paymentId = (await listDebts(a))[0].repayments[0].id;
    expect(await listDebts(b)).toEqual([]);
    for (const attempt of [() => addRepayment(b, d.id, { amount: "1", paidDate: "2026-12-02" }), () => deleteRepayment(b, paymentId), () => deleteDebt(b, d.id)]) {
      await expect(attempt()).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
    await expect(createDebt(a, { ...loan, dueDate: "2026-11-01" })).rejects.toThrow();
  });
});
