import { test, expect } from "@playwright/test";

test("shows the Grainpure brand", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Grainpure Order Portal" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Grainpure" })).toBeVisible();
});
