import { expect, test } from "@playwright/test";
import { expectFits, watchConsole } from "./helpers";

test("three demo moments, end to end", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/demo");
  await expectFits(page);

  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByRole("button", { name: "Sige, naiintindihan ko" }).click();
  await page.getByRole("button", { name: "Dagdagan ng isang linya" }).click();
  await page.getByRole("textbox").fill("Okay lang. Pagod na talaga ako.");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "naka-save" })).toBeVisible();

  await page.goto("/demo");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await page.getByRole("region", { name: "Dinner", exact: true }).getByRole("button", { name: /Pag-usapan/ }).click();
  await page.getByRole("button", { name: "Okay na, ipakita kay Doc" }).click();
  await expect(page.getByText("Naipadala na kay Doc")).toBeVisible();

  await page.goto("/demo");
  const started = Date.now();
  await page.getByRole("button", { name: "Open the doctor page" }).click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  expect(Date.now() - started).toBeLessThan(15_000);
  await expect(page.getByRole("region", { name: "Tap and words" })).toContainText("Pagod na talaga ako");
  expect(errors).toEqual([]);
});
