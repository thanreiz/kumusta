import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("two questions, no score shown to the patient; item 9 opens the safety screen", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await page.getByRole("link", { name: "Answer now" }).click();
  await page.getByRole("button", { name: "Several days" }).click();
  await expect(page.getByText("2 of 2")).toBeVisible();
  await expectFits(page);
  await page.getByRole("button", { name: "Not at all" }).click();
  await expect(page.getByRole("status")).toContainText("Saved");
  await expect(page.locator("main")).not.toContainText(/\d of \d|score/i);

  await page.goto("/phq");
  await page.getByRole("button", { name: /9 questions/ }).click();
  for (let i = 1; i <= 8; i++) {
    await expect(page.getByText(`${i} of 9`)).toBeVisible();
    await page.getByRole("button", { name: "Not at all" }).click();
  }
  await page.getByRole("button", { name: "Several days" }).click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).last().click();
  await expect(page.getByRole("heading", { name: "Kumusta", exact: true })).toBeVisible();
  await expect(page.getByText(/of 9/)).toHaveCount(0);
  expect(errors).toEqual([]);
});
