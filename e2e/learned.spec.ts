import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("patient can change and delete what was learned", async ({ page }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Learned" }).click();
  const cards = page.locator("[data-pattern]");
  await expect(cards.first()).toBeVisible();
  const count = await cards.count();
  await cards.first().getByRole("button", { name: "Edit" }).click();
  await cards.first().getByRole("textbox").fill("My own words.");
  await cards.first().getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("My own words.")).toBeVisible();
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/learned-${info.project.name}.png`, fullPage: true });
  await expect(cards.first().getByRole("heading")).toBeFocused();
  await cards.first().getByRole("button", { name: "Edit" }).click();
  await cards.first().getByRole("button", { name: "Forget" }).click();
  await page.reload();
  await expect(cards).toHaveCount(count - 1);
  expect(errors).toEqual([]);
});

test("each point shows its reasons, and a day opens its check-ins", async ({ page }) => {
  await start(page);
  await page.getByRole("link", { name: "Learned" }).click();
  await expect(page.getByText("Only you see this. Not Dr. Lim, not the AI.")).toBeVisible();
  const cards = page.locator("[data-pattern]");
  await expect(cards.first().getByRole("heading")).toHaveText("These felt good");
  await expect(cards.first()).toContainText("Coffee with Migs");
  const week = page.locator('[data-pattern="days"]');
  await expect(week.getByRole("button", { name: "Friday" })).toHaveAttribute("aria-pressed", "true");
  await expect(week).toContainText("Lunch with Tita Liza");
  await week.getByRole("button", { name: "Monday" }).click();
  await expect(week).toContainText("Commute home");
  await expect(week).not.toContainText("Lunch with Tita Liza");
  for (const day of await week.getByRole("group").getByRole("button").all()) {
    const box = (await day.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  const taps = page.locator('[data-pattern="mismatch"]');
  await expect(taps.getByRole("listitem")).toHaveCount(1);
  await taps.getByRole("button", { name: "See all 4" }).click();
  await expect(taps.getByRole("listitem")).toHaveCount(4);
  await expectFits(page);
});

test("what Kumusta worked out is called a guess, once, and still is after one is forgotten", async ({ page }) => {
  await start(page, "/learned");
  const guess = page.getByText("This is a guess from your check-ins, and it can be wrong.");
  await expect(page.locator('[data-pattern="good"]')).not.toContainText("guess");
  await expect(page.locator('[data-pattern="days"]')).toContainText("may be harder for you");
  await expect(page.locator('[data-pattern="days"]').filter({ has: guess })).toHaveCount(1);
  await expect(guess).toHaveCount(1);
  await page.locator('[data-pattern="days"]').getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Forget" }).click();
  await expect(page.locator('[data-pattern="days"]')).toHaveCount(0);
  await expect(guess).toHaveCount(1);
  await expectFits(page);
});
