import { expect, newVerifiedUser, test } from "./helpers";

test("a loan can be added, part repaid, and deleted", async ({ page }) => {
  await newVerifiedUser(page, "debts");
  await page.goto("/debts");
  await page.getByLabel("Name").fill("Ada");
  await page.getByLabel("Amount (NGN)").fill("5000");
  await page.getByRole("button", { name: "Add debt" }).click();
  await expect(page.getByText("Ada owes you")).toBeVisible();
  await page.getByLabel(/Repaid amount/).fill("2000");
  await page.getByRole("button", { name: "Record repayment" }).click();
  await expect(page.getByText(/Repaid ₦2,000.00/)).toBeVisible();
  await expect(page.getByText(/Owed to you: ₦3,000.00/)).toBeVisible();
  await page.getByRole("button", { name: "Delete debt with Ada" }).click();
  await expect(page.getByText("Nothing owed either way.")).toBeVisible();
});
