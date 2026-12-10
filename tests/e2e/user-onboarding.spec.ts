import { test, expect } from "@playwright/test";

test("role routes reject unauthenticated onboarding access", async ({ page }) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/activate/test-invitation");
  await expect(page).toHaveURL(/\/activate\/test-invitation$/);
});
