import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("one tap saves a check-in, X skips, nothing counts you", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(page.getByRole("heading", { name: "Kumusta yung dinner?" })).toBeVisible();
  await expectFits(page);
  await page.getByRole("button", { name: "Dagdagan ng isang linya" }).click();
  await page.getByRole("textbox").fill("Okay lang naman.");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kumusta yung Sunday mass?" })).toBeVisible();
  await page.getByRole("button", { name: "Laktawan itong check-in" }).click();
  await page.reload();
  await expect(page.getByText("Wala muna akong itatanong")).toBeVisible();
  await expect(page.getByText(/streak|score|missed/i)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("demo clock jumps to the end of an event", async ({ page }) => {
  await start(page);
  await page.getByText("Demo clock:").click();
  await page.getByLabel("Tumalon sa dulo ng event").selectOption("2026-12-28T09:00:00+08:00");
  await expect(page.getByRole("heading", { name: "Kumusta yung commute to work?" })).toBeVisible();
});
