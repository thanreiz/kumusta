import { expect, test } from "@playwright/test";

test("nothing before consent, and acceptance is saved", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Kumusta?" })).toBeVisible();
  await expect(page.getByRole("link", { name: /NCMH 1553/ })).toBeVisible();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How are you?" })).toBeVisible();
  await expect(page.getByText("on-duty clinic staff are alerted")).toBeVisible();
  await expect(page.getByText("How was your dinner?")).toHaveCount(0);
  await page.getByRole("button", { name: "Okay, I understand" }).click();
  await expect(page.getByRole("heading", { name: "If I don't hear from you, what should I do?" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "One gentle hello" }).click();
  await expect(page.getByText("How was your dinner?")).toBeVisible();
  await page.reload();
  await expect(page.getByText("How was your dinner?")).toBeVisible();
  await page.getByRole("link", { name: "Learned" }).click();
  const choice = page.getByRole("region", { name: "If I don't hear from you" });
  await expect(choice.getByRole("radio", { name: "One gentle hello" })).toBeChecked();
  await choice.getByRole("radio", { name: "Nothing, that's okay" }).check();
  await page.reload();
  await expect(choice.getByRole("radio", { name: "Nothing, that's okay" })).toBeChecked();
  expect(errors).toEqual([]);
});
