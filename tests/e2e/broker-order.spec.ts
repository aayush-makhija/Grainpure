import { test, expect } from "@playwright/test";

test("broker order routes require broker authentication", async ({ page }) => {
  await page.goto("/broker/customers");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/broker/orders/new");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/broker/orders/example-order");
  await expect(page).toHaveURL(/\/$/);
});
