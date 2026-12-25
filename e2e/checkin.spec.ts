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
