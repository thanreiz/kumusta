import { expect, type Locator, type Page } from "@playwright/test";

/** Fails the test on any console error or warning. */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

export async function start(page: Page, path = "/") {
  await page.goto(path);
  await begin(page);
}

/** Opens a row in My notes, unless it is open, and presses one of its buttons. */
export async function inNote(note: Locator, name: string) {
  const row = note.getByRole("heading").getByRole("button");
  if ((await row.getAttribute("aria-expanded")) !== "true") await row.click();
  await note.getByRole("button", { name, exact: true }).click();
}

/** Opener, consent and the two setup questions. */
export async function begin(page: Page) {
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Okay, I understand" }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Anything you want Dr. Lim to know first?" })).toBeVisible();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
}

export async function expectFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

/** The doctor page starts closed. This opens the other starters and every shared check-in. */
export async function openAll(page: Page) {
  for (const name of [/more things? to ask$/, /^(All \d+ check-ins|The check-in)$/]) await page.locator("summary").filter({ hasText: name }).click();
}

/** Waits until everything stands still, for a test that measures places and sizes. */
export async function settled(page: Page) {
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect!.getComputedTiming().iterations !== Infinity).length)).toBe(0);
}

/** Deleting is asked about first. The question slides open, and a tap before it is there does nothing. */
export async function yesDelete(page: Page) {
  const yes = page.getByRole("button", { name: "Yes, delete", exact: true });
  await expect(yes).toBeVisible();
  // The slide starts a frame or two after the question is there, so nothing may move for ten frames in a row.
  await page.evaluate(async () => {
    for (let still = 0; still < 10; still++) {
      await new Promise(requestAnimationFrame);
      if (document.getAnimations().some((a) => a.id === "glide")) still = 0;
    }
  });
  await yes.click();
}
