import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("patient can change and delete what was learned", async ({ page }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Natutunan" }).click();
  const cards = page.getByRole("region", { name: "Pattern" });
  await expect(cards.first()).toBeVisible();
  const count = await cards.count();
  await cards.first().getByRole("button", { name: "Baguhin" }).click();
  await cards.first().getByRole("textbox").fill("Sarili kong salita.");
  await cards.first().getByRole("button", { name: "I-save" }).click();
  await expect(page.getByText("Sarili kong salita.")).toBeVisible();
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/learned-${info.project.name}.png`, fullPage: true });
  await cards.first().getByRole("button", { name: "Kalimutan" }).click();
  await page.reload();
  await expect(cards).toHaveCount(count - 1);
  expect(errors).toEqual([]);
});
