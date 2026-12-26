import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

// specs/lantern-look.md

const week = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("listitem");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const hotline = (page: Page) => page.getByRole("link", { name: "Call NCMH 1553" });

async function expectHotline(page: Page) {
  await expect(hotline(page)).toHaveCount(1);
  await expect(hotline(page)).toBeInViewport({ ratio: 1 });
}

test("the string leaves out quiet days and shows today's answer", async ({ page }) => {
  await start(page);
  await expect(week(page).last()).toContainText("no check-in");
  await expect(week(page).filter({ hasText: "no check-in" })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Answer now" })).toHaveCount(0);
  await button(page, "Hard").click();
  const saved = page.getByRole("region", { name: "Saved" });
  await expect(saved).toContainText("Today: Hard");
  await expect(week(page).last()).toContainText("Hard");
  await expect(week(page).filter({ hasText: "no check-in" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Answer now" })).toBeVisible();
  await expectFits(page);
});

test("the hotline is in view on every patient screen", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await expect(button(page, "Start")).toBeVisible();
  await expectHotline(page);
  await button(page, "Start").click();
  await expect(button(page, "Okay, I understand")).toBeVisible();
  await expectHotline(page);
  await button(page, "Okay, I understand").click();
  await expect(page.getByRole("heading", { name: /If I don't hear from you/ })).toBeVisible();
  await expectHotline(page);
  await button(page, "Skip").click();
  await expect(page.getByRole("heading", { name: /Anything you want/ })).toBeVisible();
  await expectHotline(page);
  await button(page, "Skip").click();
  for (const [path, title] of [["/", "Kumusta"], ["/notes", "Your notes for the consult"], ["/ai-view", "What the AI sees"], ["/learned", "What Kumusta learned"], ["/phq", "Two questions"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await expectHotline(page);
    await expectFits(page);
  }
  expect(errors).toEqual([]);
});

test("an open note leaves room for the answers on a short phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await start(page);
  await button(page, "Add a line").click();
  await expect(page.getByRole("list", { name: "This week" })).toBeHidden();
  const box = (await button(page, "Okay").boundingBox())!;
  const bar = (await hotline(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  const nav = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
  expect(nav.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

test("computer: the navigation is in the header and covers nothing", async ({ page }) => {
  for (const width of [900, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    if (width === 900) await start(page);
    const nav = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
    const title = (await page.getByRole("heading", { name: "Kumusta", exact: true }).boundingBox())!;
    expect(nav.y).toBeLessThan(80);
    expect(title.x + title.width).toBeLessThanOrEqual(nav.x);
    await expectHotline(page);
    await expectFits(page);
  }
});

test("after the safety screen the header stays at the top and the reply is in view", async ({ page }) => {
  await start(page);
  await button(page, "Add a line").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Hard").click();
  await button(page, "Not now").click();
  const reply = page.getByRole("status").filter({ hasText: "The hotline is here if you need it." });
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(reply).toBeInViewport({ ratio: 1 });
    expect((await page.locator("header").first().boundingBox())!.y).toBe(0);
  }
});

test("doctor: a failed refresh is said under the page heading", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/doctor");
  await button(page, "Invite patient").click();
  await expect(page.getByRole("link", { name: "Open demo inbox" })).toBeVisible();
  await page.goto("/");
  await start(page);
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/ }).click();
  await button(page, "Approve and show my doctor").click();
  await expect(page.getByText("Sent to your doctor")).toBeVisible();
  await page.route("**/api/care", (route) => route.fulfill({ status: 500, body: "" }));
  await page.goto("/doctor");
  const notice = page.getByText("Can't refresh right now.");
  await expect(notice).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  const title = (await page.getByRole("heading", { name: "Before the consult" }).boundingBox())!;
  expect((await notice.boundingBox())!.y).toBeGreaterThan(title.y);
});
