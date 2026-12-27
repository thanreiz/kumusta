import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("one tap saves a check-in, X skips, nothing counts you", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
  await expectFits(page);
  await page.getByRole("button", { name: "Add a line" }).click();
  await page.getByRole("textbox").fill("Okay lang naman.");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Saved." })).toBeVisible();
  await expect(page.getByRole("list", { name: "This week" }).getByRole("listitem").last()).toContainText("Okay");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("heading", { name: "How was your Sunday mass?" })).toBeVisible();
  await page.getByRole("button", { name: "Skip this check-in" }).click();
  await page.reload();
  await expect(page.getByText("Nothing to ask right now")).toBeVisible();
  await expect(page.getByText(/streak|score|missed/i)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("demo clock jumps to the end of an event", async ({ page }) => {
  await start(page);
  await page.getByText("Demo clock:").click();
  await page.getByLabel("Jump to the end of an event").selectOption("2026-12-28T09:00:00+08:00");
  await expect(page.getByRole("heading", { name: "How was your commute to work?" })).toBeVisible();
});

// specs/care-look.md and the approved mockup.
test("the question and its answers are in view above the hotline", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page);
  const card = (await page.getByRole("region", { name: "Check-in" }).boundingBox())!;
  const hotline = (await page.getByRole("complementary", { name: "Crisis hotline" }).boundingBox())!;
  expect(card.y + card.height).toBeLessThanOrEqual(hotline.y);
});

test("a day in the week shows what was said then, and leads back to today", async ({ page }) => {
  await start(page);
  await expect(page.getByText("Good evening, Ana")).toBeVisible();
  await page.getByRole("button", { name: "Friday 25, Hard" }).click();
  const day = page.getByRole("region", { name: "That day" });
  await expect(day).toContainText("Lunch with Tita Liza");
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toHaveCount(0);
  await day.getByRole("button", { name: "Back to today" }).click();
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
  await expectFits(page);
});
