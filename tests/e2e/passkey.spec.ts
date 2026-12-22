import { randomIp } from "./helpers";
import { alertOf, expect, newVerifiedUser, signOut, sql, test, userIdOf } from "./helpers";

test("a passkey can be added, used to sign in without a password, and removed", async ({ page, context }) => {
  // Chromium's built-in virtual authenticator stands in for Touch ID / a security key.
  const cdp = await context.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  await context.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });

  const email = await newVerifiedUser(page, "passkey");
  await page.goto("/settings");
  await expect(page.getByText("No passkeys yet.")).toBeVisible();
  await page.getByLabel("Label for this passkey (optional)").fill("Test laptop");
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByRole("button", { name: "Remove Test laptop" })).toBeVisible();

  await signOut(page);
  await page.getByRole("button", { name: "Continue with passkey" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/settings");
  await page.getByRole("button", { name: "Remove Test laptop" }).click();
  await expect(page.getByText("No passkeys yet.")).toBeVisible();
  const [{ count }] = await sql`select count(*)::int as count from passkey where user_id = ${await userIdOf(email)}`;
  expect(count).toBe(0);

  // The device still holds the key, but the server no longer accepts it.
  await signOut(page);
  await page.getByRole("button", { name: "Continue with passkey" }).click();
  await expect(alertOf(page)).toContainText("did not work");
  await expect(page).toHaveURL(/\/login$/);
});
