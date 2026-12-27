import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

// specs/icons.md, items 3 to 7
const tabs = [
  ["/", "Check-in"],
  ["/notes", "My notes"],
  ["/ai-view", "AI view"],
  ["/learned", "Learned"],
] as const;

/** Icon-only buttons in view that have no name or are too small to tap. */
const poor = (page: Page) =>
  page.$$eval("button, a", (all) =>
    all
      .filter((b) => b.querySelector("svg") && !b.textContent!.trim() && b.checkVisibility())
      .filter((b) => !b.getAttribute("aria-label") || b.getBoundingClientRect().width < 44 || b.getBoundingClientRect().height < 44)
      .map((b) => b.outerHTML.slice(0, 120)),
  );

test("a tab keeps its icon when it is picked, and every icon button can be named and tapped", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  const nav = page.getByRole("navigation", { name: "Main" });
  const drawing = (name: string) => nav.getByRole("link", { name, exact: true }).locator("svg").innerHTML();
  const on = new Map<string, string>();
  const off = new Map<string, string>();
  for (const [path, name] of tabs) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.locator("[aria-current=page]")).toHaveText(name);
    on.set(name, await drawing(name));
    for (const [, other] of tabs) if (other !== name) off.set(other, await drawing(other));
    expect(await poor(page), path).toEqual([]);
    await expectFits(page);
  }
  for (const [, name] of tabs) expect(on.get(name), name).toBe(off.get(name));
  expect(errors).toEqual([]);
});

test("headings on the printed doctor page have no icons", async ({ page }) => {
  await start(page);
  await page.goto("/tour");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await page.getByRole("button", { name: "Approve and show my doctor" }).click();
  await page.getByRole("button", { name: /Next: Dr. Lim/ }).click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Conversation starters", exact: true })).toBeVisible();
  await expect(page.getByRole("heading").locator("svg").filter({ visible: true })).toHaveCount(0);
});
