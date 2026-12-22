import { createOTP } from "@better-auth/utils/otp";
import { expect, newVerifiedUser, signOut, test } from "./helpers";
import { PASSWORD } from "./env";

const codeFor = (base32: string) => {
  const bits = [...base32].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  return createOTP(Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2))).toString()).totp();
};

test("turning on two-factor on the website makes the next sign-in ask for a code", async ({ page }) => {
  const email = await newVerifiedUser(page, "tfa");
  await page.goto("/settings");
  await page.getByLabel("Your password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Set up two-factor" }).click();
  await expect(page.getByRole("img", { name: "QR code for your authenticator app" })).toBeVisible();
  const key = (await page.locator("p.break-all").innerText()).trim();
  await page.getByLabel("6-digit code").fill(await codeFor(key));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("On. Signing in with your password also needs a code")).toBeVisible();

  await signOut(page);
  await page.goto("/login");
  await page.getByRole("button", { name: "Use password instead" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
  await page.getByLabel("Code", { exact: true }).fill(await codeFor(key));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});
