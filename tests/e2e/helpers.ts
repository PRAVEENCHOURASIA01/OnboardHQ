import { expect, type Page } from "@playwright/test";

export const credentials = {
  email: process.env.E2E_USER_EMAIL ?? process.env.DEMO_USER_EMAIL ?? "",
  password: process.env.E2E_USER_PASSWORD ?? process.env.DEMO_USER_PASSWORD ?? "",
};

export async function login(page: Page) {
  if (!credentials.email || !credentials.password)
    throw new Error("Set DEMO_USER_EMAIL / DEMO_USER_PASSWORD (or E2E_USER_*) to run e2e tests.");
  await page.goto("/login");
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Password").fill(credentials.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/overview$/);
}

/** Pick an option from a Base UI select identified by its trigger. */
export async function choose(page: Page, trigger: ReturnType<Page["getByRole"]>, option: string) {
  await trigger.click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

export function toast(page: Page, text: string | RegExp) {
  return page.locator("[data-sonner-toast]").filter({ hasText: text }).first();
}
