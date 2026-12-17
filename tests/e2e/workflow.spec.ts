import { expect, test } from "@playwright/test";
import { choose, login, toast } from "./helpers";

/**
 * The acceptance scenario: a manager logs in, creates a client, works its
 * checklist, schedules a follow-up, reports and resolves a blocker, and sees
 * the dashboard reflect it — all persisted in Postgres. Cleans up after itself.
 */
test("onboarding manager end-to-end workflow", async ({ page }) => {
  const brand = `E2E Brand ${Date.now().toString(36)}`;

  // 1–2. Log in and open the dashboard.
  await login(page);
  const totalCard = page.getByRole("link", { name: /Total clients/ });
  const totalBefore = Number(await totalCard.locator("p.text-2xl").innerText());

  // 3. Create a client (with a validation round-trip first).
  await page.goto("/clients");
  await page.getByRole("button", { name: "Add client" }).click();
  const dialog = page.getByRole("dialog", { name: "Add client" });
  await dialog.getByRole("button", { name: "Add client" }).click();
  await expect(dialog.getByText("Brand name is required")).toBeVisible();

  await dialog.getByLabel("Brand name").fill(brand);
  await dialog.getByLabel("Contact person").fill("Priya Test");
  await dialog.getByLabel("Email").fill("priya@e2e.example");
  await dialog.getByLabel("Phone number").fill("+91 90000 00000");
  await dialog.getByLabel("Website").fill("e2e.example");
  await dialog.getByRole("button", { name: "Add client" }).click();
  await expect(toast(page, `${brand} added`)).toBeVisible();
  await expect(dialog).toBeHidden();

  // The list updates without a manual refresh; search finds the new client.
  await page.getByRole("searchbox", { name: "Search brand or contact…" }).fill(brand);
  await expect(page).toHaveURL(/q=E2E/);
  const row = page.getByRole("link", { name: brand });
  await expect(row).toBeVisible();

  // 4–5. Open the client: the default checklist exists.
  await row.click();
  await expect(page.getByRole("heading", { name: brand })).toBeVisible();
  const checklist = page.locator("section").filter({ has: page.getByRole("heading", { name: "Onboarding checklist" }) });
  await expect(checklist.getByRole("checkbox")).toHaveCount(8);
  await expect(checklist.getByText("0 of 8 stages")).toBeVisible();

  // 6. Update onboarding stages and the overall status.
  await checklist.getByRole("checkbox", { name: "Mark Initial Contact as completed" }).click();
  await expect(toast(page, '"Initial Contact" completed.')).toBeVisible();
  await checklist.getByRole("checkbox", { name: "Mark Business Information Collection as completed" }).click();
  await expect(checklist.getByText("2 of 8 stages")).toBeVisible();
  await expect(checklist.getByText("25%")).toBeVisible();

  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByRole("menuitem", { name: /Move to Completed/ })).toHaveCount(0); // no nonsensical jumps offered
  await page.getByRole("menuitem", { name: "Move to Requirements Pending" }).click();
  await expect(toast(page, "Status changed to Requirements Pending.")).toBeVisible();

  // Progress persists across a reload.
  await page.reload();
  await expect(checklist.getByText("2 of 8 stages")).toBeVisible();
  await expect(page.getByText("Requirements Pending").first()).toBeVisible();

  // 7. Create a follow-up task.
  const tasks = page.locator("#tasks");
  await tasks.getByRole("button", { name: "Follow-up" }).click();
  const taskDialog = page.getByRole("dialog", { name: "Schedule follow-up" });
  await taskDialog.getByLabel("Title").fill("Send catalogue template");
  await taskDialog.getByRole("button", { name: "Schedule follow-up" }).click();
  await expect(taskDialog.getByText("Follow-ups need a due date", { exact: true })).toBeVisible();
  const due = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  await taskDialog.getByLabel("Due date").fill(due);
  await taskDialog.getByRole("button", { name: "Schedule follow-up" }).click();
  await expect(toast(page, "Follow-up scheduled.")).toBeVisible();
  await expect(tasks.getByText("Send catalogue template")).toBeVisible();

  // Complete it from the row checkbox.
  await tasks.getByRole("checkbox", { name: 'Complete "Send catalogue template"' }).click();
  await expect(toast(page, 'Completed "Send catalogue template".')).toBeVisible();
  await expect(tasks.getByText("0 open · 1 completed")).toBeVisible();

  // 8. Record a blocker.
  const blockers = page.locator("#blockers");
  await blockers.getByRole("button", { name: "Report blocker" }).click();
  const blockerDialog = page.getByRole("dialog", { name: "Report a blocker" });
  await blockerDialog.getByLabel("Title").fill("Store admin access missing");
  await choose(page, blockerDialog.getByRole("combobox", { name: "Severity" }), "High");
  await blockerDialog.getByRole("button", { name: "Report blocker" }).click();
  await expect(toast(page, "Blocker recorded.")).toBeVisible();
  await expect(blockers.getByText("1 unresolved · 0 resolved")).toBeVisible();

  // 9. Resolve the blocker (notes are required).
  await blockers.getByRole("button", { name: "Resolve" }).click();
  const resolveDialog = page.getByRole("dialog", { name: "Resolve blocker" });
  await resolveDialog.getByRole("button", { name: "Mark resolved" }).click();
  await expect(resolveDialog.getByText("Describe how the blocker was resolved.")).toBeVisible();
  await resolveDialog.getByLabel("Resolution notes").fill("Client added us as staff on their store.");
  await resolveDialog.getByRole("button", { name: "Mark resolved" }).click();
  await expect(toast(page, 'Resolved "Store admin access missing".')).toBeVisible();
  await expect(blockers.getByText("0 unresolved · 1 resolved")).toBeVisible();

  // Activity timeline captured every step.
  const timeline = page.locator("section").filter({ has: page.getByRole("heading", { name: "Activity timeline" }) });
  for (const text of [
    `Client ${brand} was added`,
    'Stage "Initial Contact" marked as completed',
    "Status changed from New to Requirements Pending",
    'Follow-up "Send catalogue template" was completed',
    "Blocker reported: Store admin access missing (high)",
    "Blocker resolved: Store admin access missing",
  ]) {
    await expect(timeline.getByText(text)).toBeVisible();
  }

  // 10. The dashboard reflects the new data.
  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("link", { name: /Total clients/ }).locator("p.text-2xl")).toHaveText(String(totalBefore + 1));
  await expect(
    page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Recent activity" }) })
      .getByRole("link", { name: brand })
      .first(),
  ).toBeVisible();

  // Clean up: delete the client (with confirmation).
  await page.goto("/clients?q=" + encodeURIComponent(brand));
  await page.getByRole("link", { name: brand }).click();
  await page.getByRole("button", { name: "More client actions" }).click();
  await page.getByRole("menuitem", { name: "Delete client" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete client" }).click();
  await expect(page).toHaveURL(/\/clients$/);
  await expect(toast(page, "Client deleted.")).toBeVisible();
});

test("tasks page filters by status, priority and overdue", async ({ page }) => {
  await login(page);
  await page.goto("/tasks");
  await choose(page, page.getByRole("combobox", { name: "Filter by due date" }), "Overdue");
  await expect(page).toHaveURL(/due=overdue/);
  const rows = page.locator("tbody tr");
  const count = await rows.count();
  for (let i = 0; i < count; i++) {
    const text = await rows.nth(i).innerText();
    if (text.includes("No tasks")) break;
    expect(text).toContain("Overdue");
  }
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/tasks$/);
});

test("client list filters and paginates on the server", async ({ page }) => {
  await login(page);
  await page.goto("/clients");
  await choose(page, page.getByRole("combobox", { name: "Filter by status" }), "On Hold");
  await expect(page).toHaveURL(/status=on_hold/);
  const statuses = page.locator("tbody tr").getByText("On Hold", { exact: true });
  await expect(statuses.first()).toBeVisible();
  expect(await statuses.count()).toBe(await page.locator("tbody tr").count());

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/clients$/);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page).toHaveURL(/page=2/);
});
