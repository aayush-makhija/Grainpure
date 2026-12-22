import { expect, test } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function signIn(
  page: import("@playwright/test").Page,
  role: "broker" | "admin" | "supervisor",
) {
  const password = process.env[`SEED_${role.toUpperCase()}_PASSWORD`];
  if (!password) throw new Error(`Set SEED_${role.toUpperCase()}_PASSWORD to run this journey.`);
  await page.goto("/");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByRole("button", { name: "Hide password" })).toBeVisible();
  await page.getByRole("button", { name: "Hide password" }).click();
  await page
    .getByLabel("Email address")
    .fill(process.env[`SEED_${role.toUpperCase()}_EMAIL`] ?? `${role}@grainpure.local`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(
    new RegExp(role === "supervisor" ? "/warehouse(?:$|/)" : `/${role}(?:$|/)`),
  );
}

test("warehouse partially dispatches, completes, and reverses an approved order", async ({
  page,
}) => {
  await signIn(page, "broker");
  await page.goto("/broker/orders/new");
  const selects = page.locator("select");
  await selects.nth(0).locator("option").nth(1).waitFor({ state: "attached", timeout: 15_000 });
  await selects.nth(1).locator("option").nth(1).waitFor({ state: "attached", timeout: 15_000 });
  await selects.nth(0).selectOption({ index: 1 });
  await selects.nth(1).selectOption({ index: 1 });
  await page.getByRole("spinbutton").fill("5");
  await page.getByRole("button", { name: "Create draft" }).click();
  const draft = page.getByRole("link", { name: "View draft" });
  await expect(draft).toBeVisible();
  const draftPath = await draft.getAttribute("href");
  if (!draftPath) throw new Error("Created order did not include a detail link.");
  const orderId = draftPath.split("/").at(-1)!;

  await page.goto(draftPath);
  const submitResponse = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/submit"),
  );
  await page.getByRole("button", { name: "Submit for approval" }).click();
  const submission = await (await submitResponse).json();
  const orderNumber = submission.order.orderNumber as string;
  await expect(
    page.getByRole("status").filter({ hasText: "Submitted for approval" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "admin");
  await page.goto(`/admin/orders/${orderId}`);
  await page.getByRole("button", { name: "Approve order" }).click();
  await expect(
    page.getByRole("heading", { name: "Approved · waiting for dispatch" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();

  await signIn(page, "supervisor");
  await page.goto(`/warehouse/orders/${orderId}/dispatch`);
  await expect(page.getByRole("heading", { name: "Dispatch balance" })).toBeVisible();
  await page.getByRole("spinbutton").fill("2");
  await page.getByRole("button", { name: "Record dispatch" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Dispatch recorded successfully" }),
  ).toBeVisible();
  await page.getByRole("spinbutton").fill("3");
  const finalDispatch = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.url().endsWith(`/api/warehouse/orders/${orderId}/dispatches`),
  );
  await page.getByRole("button", { name: "Record dispatch" }).click();
  expect((await finalDispatch).ok()).toBe(true);
  await expect(
    page.getByRole("status").filter({ hasText: "This order is fully completed." }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.goto("/warehouse/dispatches");
  const orderDispatches = page
    .locator("article")
    .filter({ has: page.getByText(`Order ${orderNumber}`, { exact: true }) });
  await expect(orderDispatches).toHaveCount(2);
  const reversalReason = orderDispatches.first().getByLabel("Reversal reason");
  await reversalReason.fill("Correct the recorded dispatch");
  const reversalResponse = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/reversal"),
  );
  await orderDispatches.first().getByRole("button", { name: "Reverse" }).click();
  expect((await reversalResponse).ok()).toBe(true);
  await expect(
    page.getByRole("status").filter({ hasText: "Reversal recorded successfully" }),
  ).toBeVisible();
});
