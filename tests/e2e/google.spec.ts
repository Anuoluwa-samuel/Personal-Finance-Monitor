import { BASE_URL } from "./env";
import { expect, test } from "./helpers";

test("the Google button sends people to Google with this site's return address", async ({ page }) => {
  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ body: "Google" }));
  await page.goto("/login");
  const request = page.waitForRequest("https://accounts.google.com/**");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  const url = new URL((await request).url());
  expect(url.searchParams.get("redirect_uri")).toBe(`${BASE_URL}/api/auth/callback/google`);
});

test("a failed Google sign-in is explained without repeating what was in the address", async ({ page }) => {
  await page.goto("/login?error=%3Cb%3Eanything");
  await expect(page.getByRole("alert").filter({ hasText: "Google could not sign you in" })).toBeVisible();
  await expect(page.getByText("anything")).toHaveCount(0);
});
