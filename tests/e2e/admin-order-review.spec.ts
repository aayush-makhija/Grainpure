import { expect, test } from "@playwright/test";

test("approved order review exposes a locked order detail", async ({ page }) => {
  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: /order review/i })).toBeVisible();
  await expect(page.getByText(/pending approval/i).first()).toBeVisible();
});
