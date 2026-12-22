import { expect, test } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

test("Admin approves a submitted order and its Broker cannot edit it", async ({ page }) => {
  async function signIn(
    email: string | undefined,
    password: string | undefined,
    role: "admin" | "broker",
  ) {
    if (!password)
      throw new Error(`Set SEED_${role.toUpperCase()}_PASSWORD to run this order review test.`);
    await page.goto("/");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByRole("button", { name: "Hide password" })).toBeVisible();
    await page.getByRole("button", { name: "Hide password" }).click();
    await page.getByLabel("Email address").fill(email ?? `${role}@grainpure.local`);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(new RegExp(`/${role === "admin" ? "admin" : "broker"}(?:$|/)`));
  }

  await signIn(process.env.SEED_BROKER_EMAIL, process.env.SEED_BROKER_PASSWORD, "broker");
  await page.goto("/broker/orders/new");
  const selects = page.locator("select");
  await selects.nth(0).locator("option").nth(1).waitFor({ state: "attached", timeout: 15_000 });
  await selects.nth(1).locator("option").nth(1).waitFor({ state: "attached", timeout: 15_000 });
  await selects.nth(0).selectOption({ index: 1 });
  await selects.nth(1).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Create draft" }).click();
  const draftLink = page.getByRole("link", { name: "View draft" });
  await expect(draftLink).toBeVisible();
  const draftPath = await draftLink.getAttribute("href");
  if (!draftPath) throw new Error("Created draft link did not include an order path.");

  await page.goto(draftPath);
  const submitResponsePromise = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/submit"),
  );
  await page.getByRole("button", { name: "Submit for approval" }).click();
  const submittedOrder = await (await submitResponsePromise).json();
  const orderNumber = submittedOrder.order.orderNumber as string;
  expect(orderNumber).toBeTruthy();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await signIn(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD, "admin");
  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: "Orders", exact: true })).toBeVisible();
  const queuedOrder = page
    .getByRole("row")
    .filter({ has: page.getByText(orderNumber, { exact: true }) });
  await expect(queuedOrder).toBeVisible();
  await queuedOrder.getByRole("link", { name: "Review order" }).click();
  await page.getByRole("button", { name: "Approve order" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Order approved and sent to the Warehouse" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await signIn(process.env.SEED_BROKER_EMAIL, process.env.SEED_BROKER_PASSWORD, "broker");
  await page.goto(draftPath);
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit order" })).toHaveCount(0);
});
