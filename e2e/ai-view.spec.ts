import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("shows each entry with names and places swapped", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Nakikita ng AI" }).click();
  const coffee = page.getByRole("region", { name: "Coffee with Migs" });
  await expect(coffee).toContainText("Coffee with a friend");
  await expect(coffee).toContainText("Nag-coffee kami ni a friend sa a place");
  await expectFits(page);
  expect(errors).toEqual([]);
});
