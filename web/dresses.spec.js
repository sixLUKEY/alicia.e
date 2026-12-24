import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name, exact: true });
const title = (page) => page.getByRole("heading", { level: 1 });
const photo = (name) => `public/dresses/${name}.jpg`;

const file = (name) => ({
  name: name + ".jpg",
  mimeType: "image/jpeg",
  buffer: readFileSync(photo(name)),
});

const owner = async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("alicia-owner", "yes"));
};
async function change(page, id, name) {
  await page.goto("/owner/dresses/" + id);
  await page.locator("#name").fill(name);
  await expect(
    page.getByText("Customers still see the old version."),
  ).toBeVisible();
}

test.describe("customers", () => {
  test("browse by occasion, open a dress and come back", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".grid li")).toHaveCount(11);
    await expect(
      page.getByRole("button", { name: /Occasion wear/ }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: /Bridal/ }).click();
    await expect(page.locator(".grid li")).toHaveCount(3);
    await page.getByRole("link", { name: /Coral bridesmaid/ }).click();
    await expect(page).toHaveURL("/dresses/coral-bridesmaid-dresses");
    await expect(title(page)).toBeFocused();
    await expect(page).toHaveTitle("Coral bridesmaid dresses · Alicia.e");
    const ask = await link(page, "Ask for one like this").getAttribute("href");
    expect(decodeURIComponent(ask)).toContain("your Coral bridesmaid dresses");
    expect(decodeURIComponent(ask)).toContain(
      "/dresses/coral-bridesmaid-dresses",
    );
    await page.goBack();
    await expect(page).toHaveURL("/?for=bridal");
    await expect(page.locator(".grid li")).toHaveCount(3);
  });

  test("the opening photos lead to an occasion, and All leads back", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(".opening img")).toHaveCount(2);
    await link(page, "Bridal").click();
    await expect(page).toHaveURL("/?for=bridal");
    await expect(title(page)).toHaveText("Bridal");
    await expect(page.locator(".opening")).toHaveCount(0);
    await page.getByRole("button", { name: /All/ }).press("Enter");
    await expect(page.locator(".grid li")).toHaveCount(11);
    await expect(page.getByRole("button", { name: /All/ })).toBeFocused();
    await expect(page.getByRole("button", { name: /All/ })).toBeInViewport();
  });

  test("a browser with the first order gets the new one, unless it was changed", async ({
    page,
  }) => {
    const old = [
      "emerald-lace-gown",
      "royal-blue-gown",
      "tulle-sleeve-wedding-gown",
      "copper-satin-gown",
      "lilac-organza-gown",
      "black-lace-gown",
      "rose-lace-gown",
      "coral-bridesmaid-dresses",
      "emerald-satin-gown",
      "vintage-satin-dress",
      "layered-tulle-wedding-gown",
    ];
    const first = async (ids) => {
      await page.goto("/icon.png");
      await page.evaluate(async (ids) => {
        const wait = (r) =>
          new Promise((ok, no) => {
            r.onsuccess = () => ok(r.result);
            r.onerror = r.onblocked = no;
          });
        await wait(indexedDB.deleteDatabase("alicia-dresses"));
        const open = indexedDB.open("alicia-dresses", 1);
        open.onupgradeneeded = () => {
          const store = open.result.createObjectStore("dresses", {
            keyPath: "id",
          });
          ids.forEach((id, order) =>
            store.put({
              id,
              order,
              published: true,
              edit: null,
              live: { name: id, occasion: "Matric", photos: [], fabrics: "" },
            }),
          );
        };
        (await wait(open)).close();
      }, ids);
      await page.goto("/");
      return page.locator(".grid strong").first();
    };
    await expect(await first(old)).toHaveText("copper-satin-gown");
    await expect(await first([...old].reverse())).toHaveText(
      "layered-tulle-wedding-gown",
    );
  });

  test("an unknown dress and a broken photo are explained", async ({
    page,
  }) => {
    await page.route("**/royal-blue-gown-1.jpg", (route) => route.abort());
    await page.goto("/dresses/not-a-dress");
    await expect(page.getByText("no longer shown")).toBeVisible();
    await expect(page.getByText("Photo unavailable")).toBeVisible();
    await expect(page.getByText("Royal blue gown")).toBeVisible();
  });

  test("cannot open the owner's pages without signing in", async ({ page }) => {
    await page.goto("/owner/dresses/royal-blue-gown");
    await expect(title(page)).toHaveText("Owner sign in");
    await page.getByLabel("Email").fill("owner@example.com");
    await page.getByLabel("Password").fill("wrong");
    await button(page, "Sign in").click();
    await expect(page.getByRole("alert")).toBeVisible();
    await page.getByLabel("Password").fill("satin");
    await button(page, "Sign in").click();
    await expect(title(page)).toHaveText("Edit dress");
  });
});

test.describe("the owner", () => {
  test.beforeEach(owner);

  test("adds a dress, leaves halfway and publishes it later", async ({
    page,
  }) => {
    await page.goto("/owner/dresses");
    await link(page, "Add a dress").click();
    await button(page, "Publish").click();
    await expect(page.getByRole("alert")).toBeFocused();
    await expect(page.getByRole("alert").getByRole("listitem")).toHaveCount(4);
    await page
      .locator("#photos")
      .setInputFiles([
        file("black-lace-gown-1"),
        file("black-lace-gown-3"),
        { name: "bad.heic", mimeType: "image/heic", buffer: Buffer.from("no") },
      ]);
    await expect(page.getByText("1 file couldn’t be opened")).toBeVisible();
    await button(page, "Photo 2").click();
    await button(page, "Make cover").click();
    await button(page, "Occasion wear").click();
    await page.locator("#name").fill("Midnight gown");
    await page.goBack();
    await expect(page.locator(".item").first()).toContainText("Midnight gown");
    await expect(page.locator(".item").first()).toContainText("Draft");
    await page.reload();
    await page.goto("/");
    await expect(page.locator(".grid li")).toHaveCount(11);

    await page.goto("/owner/dresses");
    await page.locator(".item a").first().click();
    await expect(page.locator(".shots img")).toHaveCount(2);
    await button(page, "Publish").click();
    await expect(page.getByRole("alert")).toContainText("agreed");
    await page.locator("#consent").check();
    await button(page, "Publish").click();
    await expect(page.getByText("Midnight gown is on the site.")).toBeVisible();
    await page.goto("/?for=occasion-wear");
    await page.getByRole("link", { name: /Midnight gown/ }).click();
    await expect(page).toHaveURL("/dresses/midnight-gown");
  });

  test("a reload keeps a new dress open", async ({ page }) => {
    await page.goto("/owner/dresses/new");
    await page.locator("#name").fill("Pearl gown");
    await expect(page.getByText("Draft saved")).toBeVisible();
    await page.reload();
    await expect(page.locator("#name")).toHaveValue("Pearl gown");
    await page.locator("#name").fill("");
    await link(page, "My dresses").click();
    await expect(page.getByText("11 on the site, 0 drafts")).toBeVisible();
  });

  test("edits stay private until published and keep the link", async ({
    page,
  }) => {
    await change(page, "royal-blue-gown", "Sapphire gown");
    await page.goto("/dresses/royal-blue-gown");
    await expect(title(page)).toHaveText("Royal blue gown");
    await page.goto("/owner/dresses/royal-blue-gown");
    await button(page, "Publish changes").click();
    await expect(page.getByText("Sapphire gown is on the site.")).toBeVisible();
    await page.goto("/dresses/royal-blue-gown");
    await expect(title(page)).toHaveText("Sapphire gown");
    await change(page, "royal-blue-gown", "Oops");
    await button(page, "Undo changes").click();
    await expect(page.getByText("Changes undone.")).toBeVisible();
    await expect(page.getByText("Oops")).toHaveCount(0);
  });

  test("new photos ask for consent again", async ({ page }) => {
    await page.goto("/owner/dresses/lilac-organza-gown");
    await expect(page.locator("#consent")).toBeChecked();
    await page.locator("#photos").setInputFiles(photo("royal-blue-gown-1"));
    await expect(page.locator("#consent")).not.toBeChecked();
    await button(page, "Publish changes").click();
    await expect(page.getByRole("alert")).toContainText("agreed");
  });

  test("takes a dress off, puts it back at the same link and deletes one", async ({
    page,
  }) => {
    await page.goto("/owner/dresses/copper-satin-gown");
    await expect(button(page, "Delete draft")).toHaveCount(0);
    await button(page, "Take off the site").click();
    await expect(page.getByText("is off the site")).toBeVisible();
    await page.goto("/dresses/copper-satin-gown");
    await expect(page.getByText("no longer shown")).toBeVisible();
    await page.goto("/owner/dresses/copper-satin-gown");
    await page.locator("#name").fill("Bronze gown");
    await button(page, "Publish").click();
    await expect(page.getByText("Bronze gown is on the site.")).toBeVisible();
    await page.goto("/dresses/copper-satin-gown");
    await expect(title(page)).toHaveText("Bronze gown");

    await page.goto("/owner/dresses/copper-satin-gown");
    await button(page, "Take off the site").click();
    await page.locator(".item a").first().click();
    await button(page, "Delete draft").click();
    await expect(button(page, "Keep it")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await button(page, "Delete draft").click();
    await button(page, "Delete").click();
    await expect(page.getByText("10 on the site, 0 drafts")).toBeVisible();
  });

  test("changes the order with the keyboard", async ({ page }) => {
    await page.goto("/owner/dresses");
    await button(page, "Change order").press("Enter");
    const up = button(page, "Move Black lace gown up");
    await up.press("Enter");
    await expect(
      page.getByText("Black lace gown is now number 2."),
    ).toBeVisible();
    await expect(up).toBeFocused();
    await up.press("Enter");
    await expect(
      page.getByText("Black lace gown is now number 1."),
    ).toBeVisible();
    await expect(button(page, "Move Black lace gown down")).toBeFocused();
    await page.goto("/");
    await expect(page.locator(".grid strong").first()).toHaveText(
      "Black lace gown",
    );
    await expect(page.locator(".opening img").first()).toHaveAttribute(
      "src",
      "/dresses/black-lace-gown-1.jpg",
    );
  });

  test("two dresses with one name get their own links", async ({ page }) => {
    await page.goto("/owner/dresses/new");
    await page.locator("#photos").setInputFiles(photo("royal-blue-gown-1"));
    await page.locator("#name").fill("Royal blue gown");
    await button(page, "Matric").click();
    await page.locator("#consent").check();
    await button(page, "Publish").click();
    await expect(page.getByText("is on the site.")).toBeVisible();
    await page.goto("/dresses/royal-blue-gown-2");
    await expect(title(page)).toHaveText("Royal blue gown");
  });

  test("long names fit on a small phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await change(
      page,
      "emerald-lace-gown",
      "Supercalifragilisticexpialidocious emerald lace gown with a train",
    );
    await button(page, "Publish changes").click();
    for (const path of [
      "/owner/dresses",
      "/owner/customers",
      "/owner/customers/AE-2846",
      "/track/AE-2846",
      "/dresses/emerald-lace-gown",
      "/",
    ]) {
      await page.goto(path);
      await expect(title(page)).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        path,
      ).toBeLessThanOrEqual(0);
    }
  });
});
