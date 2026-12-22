import { expect, newVerifiedUser, test } from "./helpers";

test("pasting a bank alert fills the new transaction, which can then be saved", async ({ page }) => {
  await newVerifiedUser(page, "bank-alert");
  await page.goto("/transactions/new");
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.postData() ?? ""));
  await page.getByLabel("Paste a bank alert").fill("Acct: ******1234\nAmt: NGN5,000.00 DR\nDesc: POS PURCHASE AT SHOPRITE\nDate: 05-Dec-2026\nAvail Bal: NGN20,000.00");
  await expect(page.getByLabel("Amount (NGN)")).toHaveValue("5000.00");
  await expect(page.getByLabel("Description")).toHaveValue("POS PURCHASE AT SHOPRITE");
  await expect(page.getByLabel("Date", { exact: true })).toHaveValue("2026-12-05");
  await page.getByLabel("Category").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Save transaction" }).click();
  await expect(page).toHaveURL(/\/transactions(\?|$)/);
  await expect(page.getByText("POS PURCHASE AT SHOPRITE").first()).toBeVisible();
  expect(sent.join()).not.toContain("1234");
});
