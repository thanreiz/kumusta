import { expect, test } from "@playwright/test";

test("nothing before consent, and acceptance is saved", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "How are you?" })).toBeVisible();
  await expect(page.getByText("on-duty clinic staff are alerted")).toBeVisible();
  await expect(page.getByText("How was your dinner?")).toHaveCount(0);
  await page.getByRole("button", { name: "Okay, I understand" }).click();
  await expect(page.getByText("How was your dinner?")).toBeVisible();
  await page.reload();
  await expect(page.getByText("How was your dinner?")).toBeVisible();
  expect(errors).toEqual([]);
});
