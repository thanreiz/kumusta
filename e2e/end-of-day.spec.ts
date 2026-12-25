import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("skipped events come back once at 8 PM, and a muted topic stays quiet", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("button", { name: "Laktawan itong check-in" }).click();
  await page.getByText("Demo clock:").click();
  await page.getByRole("button", { name: /8 PM/ }).click();
  const card = page.getByRole("region", { name: "End of day" });
  await expect(card).toBeVisible();
  await expectFits(page);
  await card.getByRole("button", { name: "Dinner" }).click();
  await expect(page.getByRole("heading", { name: "Kumusta yung dinner?" })).toBeVisible();
  await page.getByRole("button", { name: "Huwag na itong banggitin" }).click();
  await page.reload();
  await expect(card).toHaveCount(0);
  await page.getByRole("link", { name: "Mga note ko" }).click();
  const muted = page.getByRole("region", { name: "Hindi na babanggitin" });
  await expect(muted.getByText("dinner")).toBeVisible();
  await muted.getByRole("button", { name: "Ibalik" }).click();
  await expect(muted).toHaveCount(0);
  expect(errors).toEqual([]);
});
