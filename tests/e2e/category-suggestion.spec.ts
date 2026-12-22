import { expect, newVerifiedUser, test } from "./helpers";

test("a new transaction suggests the category used for that description before, until one is chosen", async ({ page }) => {
  await newVerifiedUser(page, "suggest");
  const category = page.getByLabel("Category");
  const add = async () => page.goto("/transactions/new");
  await add();
  await page.getByLabel("Amount (NGN)").fill("500");
  await page.getByLabel("Description").fill("Bolt to work");
  await expect(category).toHaveValue("");
  await category.selectOption({ label: "Transport" });
  await page.getByRole("button", { name: "Save transaction" }).click();
  await expect(page).toHaveURL(/\/transactions(\?|$)/);

  await add();
  await page.getByLabel("Description").fill("bolt home");
  await expect(category.locator("option:checked")).toHaveText("Transport");
  await expect(page.getByText("Suggested from your past entries.")).toBeVisible();
  await category.selectOption({ label: "Food and groceries" });
  await page.getByLabel("Description").fill("Bolt to work");
  await expect(category.locator("option:checked")).toHaveText("Food and groceries");
});
