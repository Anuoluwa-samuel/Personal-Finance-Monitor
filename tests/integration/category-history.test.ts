import { afterAll, describe, expect, it } from "vitest";
import { createCategory, setCategoryArchived } from "@/server/categories";
import { createTransaction, listCategoryHistory } from "@/server/transactions";
import { createTestUser, deleteTestUsers, systemCategoryId } from "../support/db";

const users: string[] = [];
afterAll(() => deleteTestUsers(users));

describe("history used for category suggestions", () => {
  it("is the person's own, newest first, once per description, without archived categories", async () => {
    const [alice, bob] = [await createTestUser(), await createTestUser()];
    users.push(alice, bob);
    const food = await systemCategoryId("expense", "Food and groceries");
    const transport = await systemCategoryId("expense", "Transport");
    const old = (await createCategory(alice, { name: "Old habit", type: "expense" } as never)) as { id: string };
    const add = (user: string, description: string, categoryId: string, transactionDate: string) =>
      createTransaction(user, { kind: "expense", amount: "100", description, categoryId, transactionDate });
    await add(alice, "Lunch", transport, "2025-01-01");
    await add(alice, "lunch", food, "2025-02-01");
    await add(alice, "Cigarettes", old.id, "2025-03-01");
    await add(bob, "Bob's secret", food, "2025-03-01");
    await setCategoryArchived(alice, old.id, true);
    expect(await listCategoryHistory(alice)).toEqual([{ description: "lunch", kind: "expense", categoryId: food }]);
  });
});
