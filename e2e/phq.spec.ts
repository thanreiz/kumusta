import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("two questions, no score shown to the patient; item 9 opens the safety screen", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await page.getByRole("link", { name: "Answer", exact: true }).click();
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

test("the card offers no and yes as two buttons of the same size", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  const card = page.getByRole("region", { name: "Weekly questions" });
  await expect(card).toContainText("Two short questions");
  const no = card.getByRole("button", { name: "Not now" });
  const yes = card.getByRole("link", { name: "Answer", exact: true });
  await no.scrollIntoViewIfNeeded();
  await expect(async () => {
    const [a, b] = [(await no.boundingBox())!, (await yes.boundingBox())!];
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    expect(Math.abs(a.width - b.width)).toBeLessThan(1);
    expect(a.height).toBe(b.height);
  }).toPass({ timeout: 3000 });
  await expectFits(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expectFits(page);
  for (const it of [no, yes]) await expect.poll(() => it.evaluate((el) => el.scrollWidth - el.clientWidth), "words stay inside the button").toBeLessThanOrEqual(0);
  await no.click();
  await expect(card).toHaveCount(0);
});

test("the check stands alone, and Back leads to the question before or out", async ({ page }) => {
  await start(page, "/notes");
  await page.getByRole("link", { name: "Answer the short check" }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await expect(page.getByRole("banner")).toHaveCount(0);
  const back = page.getByRole("button", { name: "Back" });
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.getByRole("button", { name: "Several days" }).click();
  await expect(page.getByText("2 of 2")).toBeVisible();
  await back.click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await expectFits(page);
  await back.click();
  await expect(page.getByRole("heading", { name: "What Dr. Lim will see" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  await page.goto("/phq");
  await back.click();
  await expect(page.getByRole("heading", { name: "Kumusta", exact: true })).toBeVisible();
});
