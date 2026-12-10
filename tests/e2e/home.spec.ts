import { test, expect } from "@playwright/test";

test("shows the Grainpure brand", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in to your account" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Grainpure" })).toBeVisible();
});
