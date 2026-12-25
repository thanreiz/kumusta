import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("skipped events come back once at 8 PM, and a muted topic stays quiet", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("button", { name: "Skip this check-in" }).click();
  await page.getByText("Demo clock:").click();
  await page.getByRole("button", { name: /8 PM/ }).click();
  const card = page.getByRole("region", { name: "End of day" });
  await expect(card).toBeVisible();
  await expectFits(page);
  await card.getByRole("button", { name: "Dinner" }).click();
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
  await page.getByRole("button", { name: "Don't bring this up again" }).click();
  await page.reload();
  await expect(card).toHaveCount(0);
  await page.getByRole("link", { name: "My notes" }).click();
  const muted = page.getByRole("region", { name: "Never bring up" });
  await expect(muted.getByText("dinner")).toBeVisible();
  await muted.getByRole("button", { name: "Undo" }).click();
  await expect(muted).toHaveCount(0);
  expect(errors).toEqual([]);
});
