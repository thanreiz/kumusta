// The laptop used for rehearsals is not a fresh browser: "Start as Ana" must start a clean run on it.
import { expect, test, type Page } from "@playwright/test";
import { begin, openAll } from "./helpers";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const starters = (page: Page) => page.getByRole("region", { name: "Conversation starters" });

async function invite(page: Page) {
  await page.goto("/doctor");
  await button(page, "Invite patient").click();
  await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
}

async function run(page: Page) {
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await begin(page);
  await button(page, "Okay").click();
  await button(page, /^Next: Ana.s notes$/).click();
  await button(page, /^Approve and send/).click();
  await button(page, /^Next: Dr\. Lim.s page$/).click();
  await expect(starters(page)).toBeVisible();
}

test("after a leftover invite", async ({ page }) => {
  await invite(page);
  await run(page);
});

test("after a leftover invite, with the server out of reach", async ({ page }) => {
  await invite(page);
  await page.route("**/api/**", (route) => route.abort());
  await run(page);
});

test("after a patient connected from another device", async ({ page, browser }) => {
  await invite(page);
  const inbox = (await page.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!;
  const patient = await (await browser.newContext()).newPage();
  await patient.goto(inbox);
  await patient.getByRole("button", { name: /wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await button(patient, "Accept").click();
  await begin(patient);
  await expect(page.getByText("Connected, no notes yet")).toBeVisible({ timeout: 5000 });
  await run(page);
});

test("ticks from an unfinished run are gone", async ({ page }) => {
  await run(page);
  const talked = button(page, "Talked about");
  await talked.first().click();
  await expect(talked.first()).toHaveAttribute("aria-pressed", "true");
  await run(page);
  await openAll(page);
  await expect(talked).toHaveCount(3);
  for (const tick of await talked.all()) await expect(tick).toHaveAttribute("aria-pressed", "false");
});
