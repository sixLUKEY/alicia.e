import { test, expect } from "@playwright/test";
test("mobile owner updates reach the customer by code", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:5173");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (label, value) =>
    page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel("Tracking code").waitFor();
  await fill("Tracking code", "wrong");
  await click("View progress");
  await expect(page.getByRole("alert")).toBeVisible();
  await click("Owner sign in");
  await fill("Email", "owner@example.com");
  await fill("Password", "satin");
  await click("Sign in");
  await click("New customer");
  await fill("Customer name", "Jane");
  await fill("Dress name", "Wedding gown");
  await click("Save project");
  const code = await page.locator(".copy").first().innerText();
  await page.locator(".row").first().click();
  await page.getByLabel("Current stage").selectOption("3");
  await fill("Fitting", "2027-04-10");
  await fill("Note for customer", "Bring your shoes");
  await click("Save project");
  await click("Sign out");
  await page.reload();
  await fill("Tracking code", code.toLowerCase());
  await click("View progress");
  await expect(page.locator("aside")).toContainText("Bring your shoes");
  await expect(page.locator("[aria-current]")).toContainText("Fitting");
  await expect(page.locator(".dates")).toContainText("10 Apr 2027");
});

test("multiple fittings, fabric gallery and collection survive reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:5173");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Owner sign in");
  await page.getByLabel("Email").fill("owner@example.com");
  await page.getByLabel("Password").fill("satin");
  await click("Sign in");
  await page.locator(".row").first().click();
  await click("Remove fitting 2");
  await click("Add fitting");
  await page.getByLabel("Fitting 2", { exact: true }).fill("2027-03-01");
  await page.getByLabel("Current stage").selectOption({ label: "Collected" });
  await click("Save project");
  await expect(page.getByRole("alert")).toContainText("last fitting");
  await page.getByLabel("Fitting 2", { exact: true }).fill("2027-02-08");
  await click("Fabric photos (0)");
  await page
    .locator("[type=file]")
    .setInputFiles(["public/gown.jpg", "public/gown.jpg", "public/gown.jpg"]);
  await click("Remove fabric 3");
  await click("Done");
  await click("Save project");
  await expect(page.locator(".row")).toContainText("Collected");
  await page.reload();
  await click("View sample dress");
  await expect(page.locator("[aria-current]")).toHaveText("Collected");
  await expect(page.locator(".dates")).toContainText(/8 Feb 2027.*10 Feb 2027/);
  await expect(page.locator("li .swatch")).toHaveCount(2);
  await click("Enlarge fabric 2");
  await expect(
    page.getByRole("img", { name: "Enlarged fabric" }),
  ).toBeVisible();
  await click("Close preview");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
