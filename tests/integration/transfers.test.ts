import { afterAll, describe, expect, it } from "vitest";
import { createAccount, listAccounts, setAccountArchived } from "@/server/accounts";
import { createTransfer, deleteTransfer, listTransfers } from "@/server/transfers";
import { createTestUser, deleteTestUsers } from "../support/db";

const users: string[] = [];
afterAll(() => deleteTestUsers(users));

const setUp = async () => {
  const user = await createTestUser();
  users.push(user);
  const bank = await createAccount(user, { name: "Bank", openingBalance: "1000" });
  const cash = await createAccount(user, { name: "Cash" });
  return { user, bank, cash };
};
const balances = async (user: string) => Object.fromEntries((await listAccounts(user)).map((a) => [a.name, a.balance]));
const move = (from: string, to: string, over = {}) => ({ fromAccountId: from, toAccountId: to, amount: "250.50", transferDate: "2026-12-01", ...over });

describe("transfers between accounts", () => {
  it("moves the balance, once per idempotency key, and deleting puts it back", async () => {
    const { user, bank, cash } = await setUp();
    await createTransfer(user, move(bank, cash, { idempotencyKey: "same-key-1" }));
    await createTransfer(user, move(bank, cash, { idempotencyKey: "same-key-1" }));
    expect(await balances(user)).toEqual({ Bank: "749.50", Cash: "250.50" });
    const [t] = await listTransfers(user);
    expect(t).toMatchObject({ fromName: "Bank", toName: "Cash", amount: "250.50" });
    await deleteTransfer(user, t.id);
    expect(await balances(user)).toEqual({ Bank: "1000.00", Cash: "0.00" });
  });

  it("refuses the same account, an archived one, and another person's", async () => {
    const [a, b] = [await setUp(), await setUp()];
    await expect(createTransfer(a.user, move(a.bank, a.bank))).rejects.toThrow();
    await expect(createTransfer(a.user, move(a.bank, b.cash))).rejects.toMatchObject({ code: "VALIDATION" });
    await setAccountArchived(a.user, a.cash, true);
    await expect(createTransfer(a.user, move(a.bank, a.cash))).rejects.toMatchObject({ code: "VALIDATION" });
    await createTransfer(b.user, move(b.bank, b.cash));
    const [theirs] = await listTransfers(b.user);
    await expect(deleteTransfer(a.user, theirs.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await listTransfers(a.user)).toEqual([]);
  });
});
