// Light and dark (replica/brand.md, 2026-11-05). The rest of the suite runs with the browser's light
// setting, so its axe scans cover light; these cover dark, the Appearance setting and remembering it.
import type { Page } from "@playwright/test";
import { createDesign, expect, expectAccessible, signUp, test } from "./fixtures";

const LIGHT_SURFACE = "rgb(243, 246, 249)"; // #f3f6f9
const DARK_SURFACE = "rgb(2, 7, 10)"; // #02070a

const surface = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const chosen = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme ?? null);

/** Clicks a choice the way a person does: on its label (the radio itself is visually hidden). */
const choose = (page: Page, name: string) => page.locator("label", { has: page.getByRole("radio", { name }) }).click();

async function openSettings(page: Page) {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
}

test.describe("light and dark", () => {
  test("follows the computer: dark screens pass the accessibility scan", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/login");
    expect(await surface(page)).toBe(DARK_SURFACE);
    await expectAccessible(page); // Login
    await signUp(page);
    await expectAccessible(page); // Home
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Templates" }).click();
    await expect(page.getByRole("heading", { name: "Templates", level: 1 })).toBeVisible();
    await expectAccessible(page);
    await openSettings(page);
    await expectAccessible(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home" }).click();
    await createDesign(page);
    await expectAccessible(page); // the editor

    await page.emulateMedia({ colorScheme: "light" }); // the computer switches: Pitch follows
    await expect.poll(() => surface(page)).toBe(LIGHT_SURFACE);
  });

  test("a choice in Settings wins over the computer and is remembered", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await signUp(page);
    await openSettings(page);
    await expect(page.getByRole("radio", { name: "Match my computer" })).toBeChecked();

    await choose(page, "Dark");
    expect(await chosen(page)).toBe("dark");
    expect(await surface(page)).toBe(DARK_SURFACE);
    await expectAccessible(page);

    await page.reload(); // applied before the page draws, and the setting shows it
    expect(await chosen(page)).toBe("dark");
    await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();

    // the keyboard moves between the choices, as with any radio buttons
    await page.getByRole("radio", { name: "Dark" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
    expect(await surface(page)).toBe(LIGHT_SURFACE);

    await choose(page, "Match my computer");
    expect(await chosen(page)).toBeNull();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => surface(page)).toBe(DARK_SURFACE);
  });

  test("a design keeps its own colours in both themes", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await signUp(page);
    await createDesign(page, 400, 300);
    const pagePixel = () =>
      page.evaluate(() => {
        const stage = (window as unknown as { Konva: { stages: { findOne(s: string): { fill(): string } }[] } }).Konva.stages[0];
        return stage.findOne(".page").fill(); // the page's background, as drawn
      });
    expect(await pagePixel()).toBe("#ffffff");
    await page.emulateMedia({ colorScheme: "light" });
    expect(await pagePixel()).toBe("#ffffff");
  });
});
