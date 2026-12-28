import { expect, test, type Locator, type Page } from "@playwright/test";
import { begin, expectFits, inNote, watchConsole } from "./helpers";

const gaps = [120, 200, 350];
// A phone and a laptop: the next screen's button lands under the finger at different sizes.
const sizes = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
];

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });

/** Two taps at one spot, as a nervous hand makes them. A locator would wait for the next screen instead. */
async function doubleTap(page: Page, target: Locator, gap: number) {
  await target.scrollIntoViewIfNeeded();
  // The button may still be rising or unfolding.
  await page.waitForTimeout(700);
  const box = (await target.boundingBox())!;
  const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await tap();
  await page.waitForTimeout(gap);
  await tap();
  // Long enough for whatever the second tap did to show.
  await page.waitForTimeout(700);
}

/** Ana's notes are approved and the doctor page is open. */
async function toDoctor(page: Page) {
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await begin(page);
  await button(page, /^Okay/).click();
  await button(page, "Next: Ana’s notes").click();
  await inNote(page.getByRole("region", { name: "Commute home", exact: true }).first(), "Remove");
  await inNote(page.getByRole("region", { name: "Client presentation", exact: true }), "Talk about this first");
  await page.getByRole("link", { name: "See which names and places are replaced" }).click();
  await expect(page.getByRole("heading", { name: "What the AI sees" })).toBeVisible();
  await page.getByRole("link", { name: "My notes" }).first().click();
  await button(page, /^Approve and send/).click();
  await button(page, "Next: Dr. Lim’s page").click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toContainText("I barely slept last night");
}

for (const size of sizes) {
  for (const gap of gaps) {
    test(`a double tap on Start stops at consent, ${gap} ms at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await doubleTap(page, button(page, "Start"), gap);
      await expect(page.getByRole("heading", { name: "Before we start" })).toBeVisible();
      // Consent still works, once it is meant.
      await button(page, "Okay, I understand").click();
      await expect(button(page, "Skip")).toBeVisible();
    });

    test(`a double tap on Finish consult only asks, ${gap} ms at ${size.width}`, async ({ page }) => {
      test.setTimeout(90_000); // the walk to the doctor page is slow on the CI machines
      await page.setViewportSize(size);
      await toDoctor(page);
      await doubleTap(page, button(page, "Finish consult"), gap);
      await expect(button(page, "Yes, delete")).toBeVisible();
      await button(page, "Yes, delete").click();
      await expect(page.getByRole("heading", { name: "Consult finished." })).toBeVisible();
    });
  }
}

test("the way to Ana's notes stays after a reload, and after Back and Forward", async ({ page }) => {
  const errors = watchConsole(page);
  const next = button(page, "Next: Ana’s notes");
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await begin(page);
  await expect(button(page, /^Okay/)).toBeVisible();
  await expect(next).toHaveCount(0);
  await button(page, /^Okay/).click();
  await expect(next).toBeVisible();

  await page.reload();
  await expect(next).toBeVisible();
  await page.goBack();
  await expect(button(page, "Start as Ana")).toBeVisible();
  await page.goForward();
  await expect(next).toBeVisible();
  await expectFits(page);
  expect(errors).toEqual([]);
});

test("the demo path runs three times in a row in one browser", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = watchConsole(page);
  for (const run of [1, 2, 3]) {
    await test.step(`run ${run}`, async () => {
      await toDoctor(page);
      const lead = page.getByRole("region", { name: "Conversation starters" });
      // No tick and nothing open left from the run before.
      await expect(lead.getByRole("button", { name: "Talked about" })).toHaveAttribute("aria-pressed", "false");
      await expect(page.locator("details[open]")).toHaveCount(0);
      await expect(lead.getByText("Ana wants to talk about this")).toBeVisible();
      await lead.getByRole("button", { name: "Talked about" }).click();
      await button(page, "Finish consult").click();
      await button(page, "Yes, delete").click();
      await expect(page.getByRole("heading", { name: "Consult finished." })).toBeVisible();
    });
  }
  expect(errors).toEqual([]);
});
