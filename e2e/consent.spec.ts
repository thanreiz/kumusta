import { expect, test } from "@playwright/test";

test("nothing before consent, and acceptance is saved", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Kumusta ka?" })).toBeVisible();
  await expect(page.getByText("aalertuhin ang on-duty staff")).toBeVisible();
  await expect(page.getByText("Malapit na.")).toHaveCount(0);
  await page.getByRole("button", { name: "Sige, naiintindihan ko" }).click();
  await expect(page.getByText("Malapit na.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Malapit na.")).toBeVisible();
  expect(errors).toEqual([]);
});
