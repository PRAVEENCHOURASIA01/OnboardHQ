import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("mobile layout: navigation drawer and no horizontal overflow", async ({ page }) => {
  await login(page);
  for (const path of ["/overview", "/clients", "/tasks", "/settings"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Clients" }).click();
  await expect(page).toHaveURL(/\/clients$/);
});
