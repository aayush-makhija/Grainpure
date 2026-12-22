import { expect, test } from "@playwright/test";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function signIn(
  page: import("@playwright/test").Page,
  role: "admin" | "broker" | "supervisor",
) {
  const password =
    role === "admin"
      ? process.env.SEED_ADMIN_PASSWORD
      : role === "broker"
        ? process.env.SEED_BROKER_PASSWORD
        : process.env.SEED_SUPERVISOR_PASSWORD;
  if (!password) test.skip(true, `Set the seeded ${role} password to run role dashboard journeys.`);
  const email =
    role === "admin"
      ? process.env.SEED_ADMIN_EMAIL
      : role === "broker"
        ? process.env.SEED_BROKER_EMAIL
        : process.env.SEED_SUPERVISOR_EMAIL;
  await page.goto("/");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByRole("button", { name: "Hide password" })).toBeVisible();
  await page.getByRole("button", { name: "Hide password" }).click();
  await page.getByLabel("Email address").fill(email ?? `${role}@grainpure.local`);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(
    new RegExp(role === "supervisor" ? "/warehouse(?:$|/)" : `/${role}(?:$|/)`),
  );
}

test("role dashboards show scoped records and deny other dashboard APIs", async ({ page }) => {
  await signIn(page, "broker");
  await page.goto("/broker");
  await expect(page.getByRole("heading", { name: "Your order workspace" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Order search" })).toBeVisible();
  const denied = await page.request.get("/api/admin/dashboard");
  expect(denied.status()).toBe(403);
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, "admin");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Operations overview" })).toBeVisible();
  await expect(page.getByText("Recent dispatches")).toBeVisible();
});
