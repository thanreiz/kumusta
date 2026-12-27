// specs/end-to-end.md, acceptance 1 and 3: one device, one visit to /demo, then only what is on screen.
import { expect, test, type Page } from "@playwright/test";
import { begin, expectFits, watchConsole, openAll, yesDelete } from "./helpers";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
/** A main button may be built as a link. */
const next = (page: Page, name: string | RegExp) => button(page, name).or(page.getByRole("link", { name, exact: typeof name === "string" }));
const toNotes = /^Next: Ana.s notes$/;
const toDoctor = /^Next: Dr\. Lim.s page$/;

async function startAsAna(page: Page) {
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await begin(page);
}

/** Skips the questions still open until nothing is due. */
async function quiet(page: Page) {
  const anyway = button(page, "Check in anyway");
  const skip = button(page, "Skip this check-in");
  for (let i = 0; i < 20; i++) {
    await expect(anyway.or(skip)).toBeVisible();
    if (await anyway.isVisible()) return;
    const asked = await page.getByRole("region", { name: "Check-in" }).getByRole("heading").innerText();
    await skip.click();
    await expect(page.getByRole("heading", { name: asked, exact: true })).toHaveCount(0);
  }
  throw new Error("still asking after 20 skips");
}

async function approveAndOpenDoctor(page: Page) {
  await button(page, /^Approve and send/).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeInViewport();
  await expectFits(page);
  await next(page, toDoctor).click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await expectFits(page);
}

test("check in, approve, read, finish and come back to the demo", async ({ page }) => {
  const errors = watchConsole(page);
  await startAsAna(page);
  await button(page, "Okay").click();
  await expect(page.getByRole("heading", { name: "Saved." })).toBeVisible();
  await expectFits(page);
  await next(page, toNotes).click();
  await approveAndOpenDoctor(page);

  await next(page, "Finish consult").click();
  await yesDelete(page); // deleting is asked about first
  await expect(page.getByText("Consult finished.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toHaveCount(0);
  await expectFits(page);
  await next(page, "Back to the start").click();
  await expect(page).toHaveURL("/tour");
  expect(errors).toEqual([]);
});

test("a check-in Ana starts herself reaches the week, My notes and the doctor", async ({ page }) => {
  const errors = watchConsole(page);
  const line = "Made-up line about a quiet night.";
  await startAsAna(page);
  await quiet(page);
  await button(page, "Check in anyway").click();
  await expect(page.getByRole("heading", { name: "How are you right now?" })).toBeVisible();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill(line);
  await button(page, "Hard").click();
  await expect(page.getByRole("heading", { name: "Your day was hard." })).toBeVisible();
  await expect(page.getByRole("list", { name: "This week" }).getByRole("listitem").last()).toContainText("Hard");

  await next(page, toNotes).click();
  await expect(page.getByRole("region", { name: "Quick check-in" })).toContainText(line);
  await approveAndOpenDoctor(page);
  await openAll(page);
  await expect(page.getByRole("region", { name: "All shared check-ins" }).getByRole("listitem").filter({ hasText: line })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a risky line in Check in anyway shows the safety screen", async ({ page }) => {
  await startAsAna(page);
  await quiet(page);
  await button(page, "Check in anyway").click();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Hard").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible({ timeout: 1000 });
});
