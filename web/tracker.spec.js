import { test, expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });
const field = (page, name) => page.getByLabel(name, { exact: true });
async function signIn(page) {
  await page.goto("/owner/customers");
  await field(page, "Email").fill("owner@example.com");
  await field(page, "Password").fill("satin");
  await button(page, "Sign in").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "My customers",
  );
}

test("owner updates reach the customer by code", async ({ page }) => {
  await page.goto("/");
  await link(page, "Track my dress").click();
  await field(page, "Tracking code").fill("wrong");
  await button(page, "View progress").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await signIn(page);
  await link(page, "New customer").click();
  await field(page, "Customer name").fill("Jane");
  await field(page, "Dress name").fill("Wedding gown");
  await button(page, "Save customer").click();
  await expect(page.getByText("Jane’s dress is saved.")).toBeVisible();
  const code = (await page.locator(".copy").first().innerText()).trim();
  await page.locator(".row").first().click();
  await page.getByLabel("Current stage").selectOption("3");
  await field(page, "Fitting").fill("2027-04-10");
  await field(page, "Note for customer").fill("Bring your shoes");
  await button(page, "Save customer").click();
  await button(page, "Sign out").click();
  await link(page, "Track my dress").click();
  await field(page, "Tracking code").fill(code.toLowerCase());
  await button(page, "View progress").click();
  await expect(page).toHaveURL("/track/" + code);
  await page.reload();
  await expect(page.locator("aside")).toContainText("Bring your shoes");
  await expect(page.locator("[aria-current]")).toContainText("Fitting");
  await expect(page.locator(".dates")).toContainText("10 Apr 2027");
  await page.goBack();
  await expect(field(page, "Tracking code")).toBeVisible();
});

test("fittings, fabric photos and collection survive a reload", async ({
  page,
}) => {
  await signIn(page);
  await page.locator(".row").first().click();
  await button(page, "Remove fitting 2").click();
  await button(page, "Add fitting").click();
  await field(page, "Fitting 2").fill("2027-03-01");
  await page.getByLabel("Current stage").selectOption({ label: "Collected" });
  await button(page, "Save customer").click();
  await expect(page.getByRole("alert")).toContainText("last fitting");
  await field(page, "Fitting 2").fill("2027-02-08");
  await button(page, "Fabric photos (0)").click();
  await page
    .locator("[type=file]")
    .setInputFiles(["public/gown.jpg", "public/gown.jpg", "public/gown.jpg"]);
  await button(page, "Remove fabric 3").click();
  await button(page, "Done").click();
  await button(page, "Save customer").click();
  await expect(page.locator(".row")).toContainText("Collected");
  await page.goto("/track/ae2846");
  await expect(page.locator("[aria-current]")).toHaveText("Collected");
  await expect(page.locator(".dates")).toContainText(/8 Feb 2027.*10 Feb 2027/);
  await expect(page.locator("li .swatch")).toHaveCount(2);
  await button(page, "Enlarge fabric 2").click();
  await expect(
    page.getByRole("img", { name: "Enlarged fabric" }),
  ).toBeVisible();
  await button(page, "Close preview").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Know someone who needs a dress?")).toBeVisible();
});

test("a customer form left halfway is kept until it is saved or undone", async ({
  page,
}) => {
  await signIn(page);
  await link(page, "New customer").click();
  await field(page, "Customer name").fill("Thandi");
  await page.goBack();
  await link(page, "Continue new customer").click();
  await expect(field(page, "Customer name")).toHaveValue("Thandi");
  await page.reload();
  await expect(field(page, "Customer name")).toHaveValue("Thandi");
  await button(page, "Undo changes").click();
  await expect(link(page, "New customer")).toBeVisible();
  await expect(page.locator(".row")).toHaveCount(1);
});

test("a collected dress can start a new dress without the customer's name", async ({
  page,
}) => {
  await signIn(page);
  await page.locator(".row").first().click();
  await page.getByLabel("Current stage").selectOption({ label: "Collected" });
  await button(page, "Save customer").click();
  await page.locator(".row").first().click();
  await link(page, "Add this dress to the site").click();
  await expect(page.locator("#name")).toHaveValue("Champagne matric gown");
  await expect(page.getByText("Leila")).toHaveCount(0);
});
