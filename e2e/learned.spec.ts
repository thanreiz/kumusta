import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("patient can change and delete what was learned", async ({ page }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Learned" }).click();
  const cards = page.getByRole("region", { name: "Pattern" });
  await expect(cards.first()).toBeVisible();
  const count = await cards.count();
  await cards.first().getByRole("button", { name: "Edit" }).click();
  await cards.first().getByRole("textbox").fill("My own words.");
  await cards.first().getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("My own words.")).toBeVisible();
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/learned-${info.project.name}.png`, fullPage: true });
  await cards.first().getByRole("button", { name: "Forget" }).click();
  await page.reload();
  await expect(cards).toHaveCount(count - 1);
  expect(errors).toEqual([]);
});
