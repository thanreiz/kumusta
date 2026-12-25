import { expect, type Page } from "@playwright/test";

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
