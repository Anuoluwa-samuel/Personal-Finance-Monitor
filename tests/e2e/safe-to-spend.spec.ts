import { expect, newVerifiedUser, test } from "./helpers";

test("Home asks for a budget, then shows what is safe to spend today", async ({ page }) => {
  await newVerifiedUser(page, "safe");
  await page.goto("/transactions/new");
  await page.getByLabel("Amount (NGN)").fill("500");
  await page.getByLabel("Description").fill("Lunch");
  await page.getByLabel("Category").selectOption({ label: "Food and groceries" });
  await page.getByRole("button", { name: "Save transaction" }).click();
  await expect(page).toHaveURL(/\/transactions(\?|$)/);
  await page.goto("/dashboard");
  const card = page.getByRole("region", { name: "Safe to spend today" });
  await card.getByRole("link", { name: "Set a budget for this month" }).click();
  await page.getByLabel(/overall/i).first().fill("100000");
  await page.getByRole("button", { name: /save|create/i }).click();
  await expect(page).not.toHaveURL(/budgets\/new/);
  await page.goto("/dashboard");
  await expect(card).toContainText("99,500.00 left for");
});
