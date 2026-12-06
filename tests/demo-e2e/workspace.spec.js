import { test as base, expect } from "@playwright/test";

// Public demo tests intentionally use no authentication or database fixtures.
const test = base.extend({
  apiRequests: [async ({ page }, use) => {
    const requests = [];
    page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/")) requests.push(request.url()); });
    await use(requests);
    expect(requests, "Anonymous demo interactions must never access live APIs").toEqual([]);
  }, { auto: true }],
});

async function openChecklist(page, name = "Larkspur Booking Portal") {
  await page.getByRole("button", { name: `Open ${name} checklist`, exact: true }).click();
  return page.getByRole("dialog", { name: `${name} checklist`, exact: true });
}

async function visitTable(page) {
  await page.getByRole("link", { name: "Table View", exact: true }).first().click();
  await expect(page).toHaveURL(/\/demo\/table$/);
}

test("edits use the real checklist and persist through views and refresh, then reset", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByText("Interactive demo", { exact: true })).toBeVisible();
  let checklist = await openChecklist(page);
  const checkbox = checklist.getByRole("checkbox").first();
  await expect(checkbox).toBeChecked();
  await checkbox.focus();
  await checkbox.press("Space");
  await expect(checkbox).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(checklist).not.toBeVisible();
  await visitTable(page);
  await expect(page.getByRole("button", { name: "Archive Larkspur Booking Portal", exact: true }).first()).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  checklist = await openChecklist(page);
  await expect(checklist.getByRole("checkbox").first()).not.toBeChecked();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Reset demo/ }).click();
  checklist = await openChecklist(page);
  await expect(checklist.getByRole("checkbox").first()).toBeChecked();
});

test("project metadata remains editable and survives a reload", async ({ page }) => {
  await page.goto("/demo");
  const card = page.getByTestId("project-card-demo-larkspur");
  await card.getByRole("button", { name: "Options for Larkspur Booking Portal", exact: true }).click();
  await card.getByRole("button", { name: "Edit Project", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit project", exact: true });
  await dialog.getByLabel(/Project Name/).fill("Larkspur — ready for review");
  await dialog.getByRole("button", { name: "Save Changes", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open Larkspur — ready for review checklist", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Open Larkspur — ready for review checklist", exact: true })).toBeVisible();
});

test("creates a project, archives it, restores it, and resets the sample workspace", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: /New Project/ }).click();
  await page.getByRole("dialog", { name: "Create New Project", exact: true }).getByRole("button", { name: /Custom Project/ }).click();
  const customize = page.getByRole("dialog", { name: "Customize Tasks", exact: true });
  await customize.getByLabel(/Project Name/).fill("Demo launch review");
  await customize.getByRole("button", { name: "Create Project", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open Demo launch review checklist", exact: true })).toBeVisible();
  await visitTable(page);
  await page.getByRole("button", { name: "Archive Demo launch review", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "Archive Demo launch review", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: /^Archived projects/ }).click();
  await page.getByRole("button", { name: "Restore Demo launch review", exact: true }).first().click();
  await page.getByRole("button", { name: /^Active projects/ }).click();
  await expect(page.getByRole("button", { name: "Archive Demo launch review", exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: /Reset demo/ }).click();
  await expect(page.getByRole("button", { name: "Archive Demo launch review", exact: true })).toHaveCount(0);
});

test("mobile dialogs keep keyboard focus and return it to the opener", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const opener = page.getByRole("button", { name: /New Project/ });
  await opener.focus();
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Create New Project", exact: true });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("a blocked storage API still allows local editing and reset", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", { configurable: true, get() { throw new Error("Storage unavailable"); } });
  });
  await page.goto("/demo");
  await expect(page.getByText(/changes last until you leave this page/)).toBeVisible();
  const checklist = await openChecklist(page);
  await checklist.getByRole("checkbox").first().focus();
  await checklist.getByRole("checkbox").first().press("Space");
  await expect(checklist.getByRole("checkbox").first()).not.toBeChecked();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Reset demo/ }).click();
  const restored = await openChecklist(page);
  await expect(restored.getByRole("checkbox").first()).toBeChecked();
});

test("phone matrix switches projects and preserves an edited status on reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/table");
  const project = page.getByLabel("Project", { exact: true });
  await project.selectOption({ label: "Ledgerly Billing API" });
  const statuses = page.getByRole("combobox", { name: /^Status of .+ in Ledgerly Billing API$/ });
  const status = statuses.first();
  const label = await status.getAttribute("aria-label");
  await status.selectOption("Blocked");
  await page.reload();
  await project.selectOption({ label: "Ledgerly Billing API" });
  await expect(page.getByRole("combobox", { name: label, exact: true })).toHaveValue("Blocked");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
