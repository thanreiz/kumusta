import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole, settled } from "./helpers";

const item = (page: Page, id: string) => page.locator(`[data-pattern="${id}"]`);

test("patient can change and forget what was learned", async ({ page }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Learned" }).click();
  const items = page.locator("[data-pattern]");
  await expect(items.first()).toBeVisible();
  const count = await items.count();
  const good = item(page, "friends");
  await good.locator("summary").click();
  await good.getByRole("button", { name: "Say it your way" }).click();
  await good.getByRole("textbox").fill("My own words.");
  await good.getByRole("button", { name: "Save" }).click();
  await expect(good.locator("summary")).toHaveText("My own words.");
  await expect(good.getByRole("button", { name: "Say it your way" })).toBeFocused();
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/learned-${info.project.name}.png`, fullPage: true });
  await good.getByRole("button", { name: "Forget this" }).click();
  await expect(items).toHaveCount(count - 1);
  await page.reload();
  await expect(items).toHaveCount(count - 1);
  expect(errors).toEqual([]);
});

test("each sentence opens the check-ins it comes from", async ({ page }) => {
  await start(page);
  await page.getByRole("link", { name: "Learned" }).click();
  await expect(page.getByText("Only you see this. Not Dr. Lim, not the AI.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "About you, Ana" })).toBeVisible();
  await expect(page.locator("[data-pattern]").first()).toContainText("Time with friends");
  await expect(page.getByText("“I felt lighter”")).toBeVisible();
  await expect(page.locator("[data-pattern] li").filter({ visible: true })).toHaveCount(0);
  for (const [id, title, rows] of [["friends", "Coffee with Migs", 3], ["family", "Lunch with Tita Liza", 2], ["home", "Commute home", 2], ["days", "Lunch with Tita Liza", 6], ["mismatch", "Christmas Eve dinner", 4]] as const) {
    await item(page, id).locator("summary").click();
    await expect(item(page, id).getByRole("listitem")).toHaveCount(rows);
    await expect(item(page, id).getByRole("listitem").filter({ hasText: title }).first()).toBeVisible();
    expect((await item(page, id).locator("summary").boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await expectFits(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expectFits(page);
});

test("what Kumusta worked out reads as a guess, and forgetting everything leaves a kind note", async ({ page }) => {
  await start(page, "/learned");
  await expect(item(page, "days")).toContainText("may be harder for you");
  for (const id of ["friends", "family", "home", "days", "mismatch"]) {
    await item(page, id).locator("summary").click();
    // The longest one is still unfolding when a robot taps.
    await settled(page);
    await item(page, id).getByRole("button", { name: "Forget this" }).click();
    await expect(item(page, id)).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "All forgotten" })).toBeVisible();
  await expect(page.getByText("You asked Kumusta to forget these.")).toBeVisible();
  await expect(page.getByText("After a few check-ins")).toHaveCount(0);
});
