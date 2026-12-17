import { expect, test } from "@playwright/test";
import { credentials, login } from "./helpers";

test.describe("authentication and protected routes", () => {
  test("redirects signed-out visitors to the login page, keeping the destination", async ({ page }) => {
    await page.goto("/clients");
    await expect(page).toHaveURL(/\/login\?next=%2Fclients/);
    await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
  });

  test("protects every app route", async ({ page }) => {
    for (const path of ["/overview", "/overview/analytics", "/tasks", "/tasks/blockers", "/settings"]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/login/);
    }
  });

  test("shows validation and a clear error for wrong credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();

    await page.getByLabel("Email").fill(credentials.email);
    await page.getByLabel("Password").fill("definitely-wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Incorrect email or password." })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("signs in, persists the session, and signs out", async ({ page }) => {
    await login(page);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

    // Session survives a reload and returning to /login bounces back into the app.
    await page.reload();
    await expect(page).toHaveURL(/\/overview$/);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/overview$/);

    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/login/);
  });

  test("returns to the requested page after signing in", async ({ page }) => {
    await page.goto("/tasks/blockers");
    await page.getByLabel("Email").fill(credentials.email);
    await page.getByLabel("Password").fill(credentials.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/tasks\/blockers$/);
  });
});
