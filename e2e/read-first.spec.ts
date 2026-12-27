import { expect, test, type Page } from "@playwright/test";
import { expectFits, inNote, start, watchConsole, openAll } from "./helpers";

const card = (page: Page) => page.getByRole("region", { name: "Please read this first" });

/** Tonight's check-in with this line, then everything is approved. */
async function share(page: Page, line: string, remove = false) {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill(line);
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  if (remove) await inNote(page.getByRole("region", { name: "Dinner", exact: true }), "Remove");
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  await page.goto("/doctor");
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
}

test("a serious line Ana shared comes before every question, with no request", async ({ page }) => {
  const errors = watchConsole(page);
  await share(page, "It was fine. I want to kill myself.");
  await expect(card(page)).toContainText("It was fine. I want to kill myself.");
  await expect(card(page).locator("mark")).toHaveText("I want to kill myself.");
  await expect(card(page)).toContainText("Sun, Dec 27");
  await expect(card(page)).toContainText("Kumusta has not contacted anyone.");
  await expect(card(page)).toContainText("It can miss things, so please still ask.");
  await expect(card(page).getByRole("heading")).toBeInViewport({ ratio: 1 });
  const y = async (name: string) => (await page.getByRole("region", { name }).boundingBox())!.y;
  expect(await y("Please read this first")).toBeLessThan(await y("Conversation starters"));
  await openAll(page);
  const row = page.getByRole("region", { name: "All shared check-ins" }).getByRole("listitem").filter({ hasText: "kill myself" });
  await expect(row.getByText("Read first")).toBeVisible();
  await expectFits(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expectFits(page);
  await page.emulateMedia({ media: "print" });
  await expect(card(page)).toBeVisible();
  await expect(row).toBeVisible();
  expect(errors).toEqual([]);
});

test("a risky line is in the card too", async ({ page }) => {
  await share(page, "hindi ko na kaya");
  await expect(card(page)).toContainText("hindi ko na kaya");
});

test("a line Ana took out leaves no card and no hint", async ({ page }) => {
  await share(page, "I want to kill myself", true);
  await expect(card(page)).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText(/read first|kill myself/i);
});

test("with nothing found there is no card", async ({ page }) => {
  await start(page);
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  await page.goto("/doctor");
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});
