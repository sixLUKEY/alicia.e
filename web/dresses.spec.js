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

  for (const reducedMotion of ["no-preference", "reduce"])
    test(`the large name shrinks into the header while scrolling (${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/");
      const name = page.locator("header .logo");
      const opening = page.locator(".opening");
      await expect(opening).toBeVisible();
      const bottom = (box) => box.y + box.height;
      const right = (box) => box.x + box.width;
      const large = await name.boundingBox();
      expect(large.width).toBeGreaterThan(300);

      await page.evaluate(() => scrollTo(0, 60));
      await expect
        .poll(async () => bottom(await name.boundingBox()))
        .toBeLessThan(bottom(large) - 40);

      await page.evaluate(() => scrollTo(0, 1200));
      await expect
        .poll(async () => (await name.boundingBox()).width)
        .toBeLessThan(150);
      const small = await name.boundingBox();
      expect(small.y).toBeGreaterThanOrEqual(0);
      expect(small.y + small.height).toBeLessThanOrEqual(72);

      // On a phone it settles on the left, well apart from the link.
      expect(small.x).toBeLessThan(24);
      const track = page.getByRole("link", { name: "Track my dress" });
      expect((await track.boundingBox()).x - right(small)).toBeGreaterThan(80);

      // The same place as on every other page.
      await page.getByRole("link", { name: "Track my dress" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const other = await name.boundingBox();
      const middle = (box) => box.x + box.width / 2;
      expect(Math.abs(middle(other) - middle(small))).toBeLessThan(2);
      expect(Math.abs(other.y - small.y)).toBeLessThan(2);
      expect(right(await track.boundingBox())).toBe(370);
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
    await button(page, "Black lace gown, number 3").press("Enter");
    await button(page, "Move one earlier").press("Enter");
    await expect(
      page.getByText("Black lace gown is now number 2."),
    ).toBeVisible();
    await button(page, "Move one earlier").press("Enter");
    await expect(
      page.getByText("Black lace gown is now number 1."),
    ).toBeVisible();
    await expect(button(page, "Black lace gown, number 1")).toBeFocused();
    await button(page, "Undo").click();
    await expect(button(page, "Black lace gown, number 2")).toBeVisible();
    await button(page, "Black lace gown, number 2").press("Enter");
    await button(page, "Make first").press("Enter");
    await expect(button(page, "Black lace gown, number 1")).toBeFocused();
    await page.goto("/");
    await expect(page.locator(".grid strong").first()).toHaveText(
      "Black lace gown",
    );
    await expect(page.locator(".opening img").first()).toHaveAttribute(
      "src",
      "/dresses/black-lace-gown-1.jpg",
    );
  });

  test("moves a dress within its occasion and leaves the others alone", async ({
    page,
  }) => {
    const names = page.locator(".grid strong");
    await page.goto("/");
    await expect(names).toHaveCount(11);
    const before = await names.allTextContents();
    await page.goto("/owner/dresses");
    await button(page, "Change order").click();
    await page.getByLabel("Occasion").selectOption("Bridal");
    await expect(page.locator(".item")).toHaveCount(3);
    await button(page, "Coral bridesmaid dresses, number 3").click();
    await button(page, "Lace gown with tulle sleeves, number 1").click();
    await expect(page.getByText("dresses is now number 1.")).toBeVisible();
    await page.goto("/?for=bridal");
    await expect(names).toHaveText([
      "Coral bridesmaid dresses",
      "Lace gown with tulle sleeves",
      "Layered tulle wedding gown",
    ]);
    await page.goto("/");
    const bridal = (name) => /tulle|bridesmaid/i.test(name);
    await expect(names).toHaveCount(11);
    const after = await names.allTextContents();
    expect(after.filter((n) => !bridal(n))).toEqual(
      before.filter((n) => !bridal(n)),
    );
    expect(after.map(bridal)).toEqual(before.map(bridal));
  });

  test("finds dresses, and keeps the filters while editing one", async ({
    page,
  }) => {
    const items = page.locator(".item");
    await page.goto("/owner/dresses");
    await page.getByLabel("Search").fill("ZARA satin");
    await expect(items).toHaveCount(2);
    await expect(page.getByText("Showing 2 of 11")).toBeVisible();
    await page.getByRole("link", { name: /Emerald satin/ }).click();
    await link(page, "My dresses").click();
    await expect(page.getByLabel("Search")).toHaveValue("ZARA satin");
    await expect(items).toHaveCount(2);
    await page.getByLabel("Occasion").selectOption("Bridal");
    await expect(page.getByText("No dresses match.")).toBeVisible();
    await button(page, "Clear filters").click();
    await expect(items).toHaveCount(11);
    await page.getByLabel("Sort").selectOption("name");
    await expect(items.first()).toContainText("Black lace gown");
  });

  test("changes several dresses at once, and undoes it", async ({ page }) => {
    const pick = (name) => page.locator(".item", { hasText: name }).click();
    await page.goto("/owner/dresses");
    await button(page, "Select").click();
    await pick("Black lace gown");
    await pick("Rose lace gown");
    await button(page, "Take 2 off the site").click();
    await expect(page.getByText("9 on the site, 2 drafts")).toBeVisible();
    await expect(button(page, "Done")).toBeFocused();
    await button(page, "Undo").click();
    await expect(page.getByText("11 on the site, 0 drafts")).toBeVisible();

    await pick("Black lace gown");
    await pick("Rose lace gown");
    await page.getByLabel("Change occasion").selectOption("Occasion wear");
    await expect(
      page.getByText("2 dresses are now Occasion wear"),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Changed/ })).toContainText(
      "2",
    );
    await button(page, "Publish 2").click();
    await expect(page.getByText("2 dresses are on the site.")).toBeVisible();
    await page.goto("/?for=occasion-wear");
    await expect(page.locator(".grid li")).toHaveCount(2);
  });

  test("publishes only drafts that are ready and deletes only drafts", async ({
    page,
  }) => {
    await page.goto("/owner/dresses/new");
    await page.locator("#name").fill("Pearl gown");
    await expect(page.getByText("Draft saved")).toBeVisible();
    await page.goto("/owner/dresses/copper-satin-gown");
    await button(page, "Take off the site").click();
    await expect(page.locator(".item", { hasText: "Pearl" })).toContainText(
      "Needs photos, an occasion, consent",
    );
    await button(page, "Select").click();
    await button(page, "Select all 12").click();
    await expect(page.getByText("1 isn’t ready to publish")).toBeVisible();
    await button(page, "Publish 1").click();
    await expect(
      page.getByText("Copper satin gown is on the site."),
    ).toBeVisible();
    await button(page, "Select all 12").click();
    await button(page, "Delete 1 draft").click();
    await expect(page.getByRole("dialog")).toContainText("Pearl gown");
    await expect(button(page, "Keep it")).toBeFocused();
    await button(page, "Delete").click();
    await expect(page.getByText("11 on the site, 0 drafts")).toBeVisible();
    await expect(page.locator(".item")).toHaveCount(11);
  });

  test("undoing a first publish restores the draft", async ({ page }) => {
    await page.goto("/owner/dresses/new");
    await page.locator("#photos").setInputFiles(photo("royal-blue-gown-1"));
    await page.locator("#name").fill("Pearl gown");
    await button(page, "Matric").click();
    await page.locator("#consent").check();
    await expect(page.getByText("Draft saved")).toBeVisible();
    await link(page, "My dresses").click();
    await expect(page.locator(".item").first()).toContainText(
      "Ready to publish",
    );
    await button(page, "Select").click();
    await page.locator(".item").first().click();
    await button(page, "Publish 1").click();
    await expect(page.getByText("12 on the site, 0 drafts")).toBeVisible();
    await button(page, "Undo").click();
    await expect(page.getByText("11 on the site, 1 draft")).toBeVisible();
    await expect(page.locator(".item")).toHaveCount(12);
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
