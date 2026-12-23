import { expect, newVerifiedUser, test } from "./helpers";

test("the monthly report totals the month and ignores a bad month", async ({ page }) => {
  await newVerifiedUser(page, "report");
  await page.goto("/transactions/new");
  await page.getByLabel("Amount (NGN)").fill("1234");
  await page.getByLabel("Description").fill("Lunch");
  await page.getByLabel("Category").selectOption({ label: "Food and groceries" });
  await page.getByRole("button", { name: "Save transaction" }).click();
  await expect(page).toHaveURL(/\/transactions(\?|$)/);
  await page.goto("/report?month=nonsense");
  await expect(page.getByRole("row", { name: /Food and groceries/ })).toContainText("1,234.00");
  await page.getByRole("link", { name: "Previous month" }).click();
  await expect(page.getByText("No expenses recorded.")).toBeVisible();
});
