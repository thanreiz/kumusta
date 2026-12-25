import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("remove with undo, mark a topic, send the evening before", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "Mga note ko" }).click();
  const send = page.getByRole("button", { name: "Okay na, ipakita kay Doc" });
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: /tumalon sa gabi/ }).click();

  const mrt = page.getByRole("region", { name: "Commute pauwi" }).last();
  await mrt.getByRole("button", { name: "Tanggalin" }).click();
  await expect(page.getByText("Hindi isasama: 1.")).toBeVisible();
  await page.getByRole("button", { name: "Ibalik" }).click();
  await expect(page.getByText(/Hindi isasama:/)).toHaveCount(0);
  await mrt.getByRole("button", { name: "Tanggalin" }).click();

  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: /Pag-usapan/ }).click();
  await expectFits(page);
  await send.click();
  await expect(page.getByText("Naipadala na kay Doc")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Naipadala na kay Doc")).toBeVisible();
  expect(errors).toEqual([]);
});
