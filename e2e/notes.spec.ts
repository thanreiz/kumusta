import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("remove with undo, mark a topic, send the evening before", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("link", { name: "My notes" }).click();
  const send = page.getByRole("button", { name: "Approve and show my doctor" });
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: /jump to the evening before/i }).click();

  const mrt = page.getByRole("region", { name: "Commute home" }).last();
  await mrt.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Left out: 1.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(/Left out:/)).toHaveCount(0);
  await mrt.getByRole("button", { name: "Remove" }).click();

  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: /talk about this/ }).click();
  await expectFits(page);
  await send.click();
  await expect(page.getByRole("heading", { name: "Sent to Dr. Lim." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Sent to Dr. Lim." })).toBeVisible();
  expect(errors).toEqual([]);
});
