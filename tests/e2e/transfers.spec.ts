import { expect, newVerifiedUser, test } from "./helpers";

test("money moved between accounts changes both balances", async ({ page }) => {
  await newVerifiedUser(page, "transfer");
  for (const [name, opening] of [["Bank", "5000"], ["Cash", "0"]]) {
    await page.goto("/accounts");
    const add = page.getByRole("region", { name: "Add an account" });
    await add.getByLabel(/name/i).fill(name);
    await add.getByLabel(/opening/i).fill(opening);
    await add.getByRole("button", { name: "Add account" }).click();
    await expect(page.getByRole("button", { name: `Archive ${name}` })).toBeVisible();
  }
  const move = page.getByRole("region", { name: "Move money between accounts" });
  await move.getByLabel("From", { exact: true }).selectOption({ label: "Bank" });
  await move.getByLabel("To", { exact: true }).selectOption({ label: "Cash" });
  await move.getByLabel("Amount to move (NGN)").fill("1500");
  await move.getByRole("button", { name: "Move money" }).click();
  await expect(move.getByRole("list", { name: "Transfers" })).toContainText("Bank → Cash");
  await expect(page.getByText("3,500.00")).toBeVisible();
  await move.getByRole("button", { name: /Delete transfer/ }).click();
  await expect(page.getByText("5,000.00").first()).toBeVisible();
  await expect(move.getByRole("list", { name: "Transfers" })).toHaveCount(0);
});
