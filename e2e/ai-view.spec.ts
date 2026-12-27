import { expect, test } from "@playwright/test";
import { expectFits, inNote, start, watchConsole } from "./helpers";

test("one real example comes first, and says when the AI reads it", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page, "/ai-view");
  await expect(page.getByRole("heading", { level: 1, name: "What the AI sees" })).toBeVisible();
  const example = page.getByRole("region", { name: "One example" });
  await expect(example).toContainText("You wrote");
  await expect(example).toContainText("The AI reads");
  await expect(example.getByText("The AI reads this only after you tap Approve in My notes.")).toBeInViewport({ ratio: 1 });
  await expect(example).toContainText("It never gets your own words for Dr. Lim or your mood question answers.");
  await expect(page.getByRole("region", { name: "Not sent" })).toHaveCount(0);
  await expect(page.getByText("You wrote", { exact: true }).filter({ visible: true })).toHaveCount(1);
  await expectFits(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expectFits(page);
  expect(errors).toEqual([]);
});

test("a row shows what the AI reads in full, and opens to what Ana wrote", async ({ page }) => {
  await start(page, "/ai-view");
  const row = page.getByRole("region", { name: /had a name or place replaced/ }).getByRole("listitem").filter({ hasText: "I felt lighter" });
  const button = row.getByRole("button");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(row).toContainText("Coffee with a friend");
  await expect(row).toContainText("Had coffee with a friend somewhere");
  for (const hidden of await row.getByText(/Migs/).all()) await expect(hidden).toBeHidden();
  const cut = await page.getByRole("region", { name: /had a name or place replaced/ }).locator("p, span").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === "hidden" && !el.classList.contains("sr-only")).length);
  expect(cut).toBe(0);
  expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(row.getByText("Had coffee with Migs in Kapitolyo, I felt lighter.")).toBeVisible();
  await row.getByRole("link", { name: "Remove this check-in in My notes" }).click();
  await expect(page).toHaveURL(/\/notes$/);
});

test("check-ins with nothing to replace wait in one closed row, each shown once", async ({ page }) => {
  await start(page, "/ai-view");
  const line = page.getByText("They all looked happy. I just felt not myself.");
  await expect(line).toBeHidden();
  await page.getByText(/^\d+ had nothing to replace$/).click();
  await expect(line).toHaveCount(1);
  await expect(line).toBeVisible();
});

test("what was removed is named, and is nowhere else on the page", async ({ page }) => {
  await start(page, "/notes");
  await inNote(page.getByRole("region", { name: "Coffee with Migs" }), "Remove");
  await page.goto("/ai-view");
  await expect(page.getByText("1 not sent", { exact: true })).toBeVisible();
  const held = page.getByRole("region", { name: "Not sent" });
  await expect(held.getByRole("listitem")).toHaveText(/Coffee with Migs\s*Wed, Dec 23/);
  await expect(held.getByRole("link", { name: "Bring it back in My notes" })).toBeVisible();
  await expect(page.getByText("It never gets your own words")).toHaveCount(1);
  await expect(page.getByText("I felt lighter")).toHaveCount(0);
});
