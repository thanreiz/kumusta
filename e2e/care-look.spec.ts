import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

// specs/care-look.md

const week = (page: Page) => page.getByRole("list", { name: "This week" }).getByRole("listitem");
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const hotline = (page: Page) => page.getByRole("link", { name: "Call NCMH 1553" });

async function expectHotline(page: Page) {
  await expect(hotline(page)).toHaveCount(1);
  await expect(hotline(page)).toBeInViewport({ ratio: 1 });
}

test("the day strip leaves out quiet days and shows today's answer", async ({ page }) => {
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

test("the hotline is in view on the check-in, and not on the other patient screens", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await expect(button(page, "Start")).toBeVisible();
  await expect(hotline(page)).toHaveCount(0);
  await button(page, "Start").click();
  await expect(button(page, "Okay, I understand")).toBeVisible();
  await expect(hotline(page)).toHaveCount(0);
  await button(page, "Okay, I understand").click();
  await expect(page.getByRole("heading", { name: /If I don't hear from you/ })).toBeVisible();
  await expect(hotline(page)).toHaveCount(0);
  await button(page, "Skip").click();
  await expect(page.getByRole("heading", { name: /Anything you want/ })).toBeVisible();
  await expect(hotline(page)).toHaveCount(0);
  await button(page, "Skip").click();
  for (const [path, title] of [["/", "Kumusta"], ["/notes", "What Dr. Lim will see"], ["/ai-view", "What the AI sees"], ["/learned", "What Kumusta learned"], ["/phq", "Two questions"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    if (path === "/") await expectHotline(page);
    else await expect(hotline(page)).toHaveCount(0);
    await expectFits(page);
  }
  expect(errors).toEqual([]);
});

test("a risky line on another page still brings the hotline, and it stays while moving on", async ({ page }) => {
  await start(page, "/learned");
  await page.locator("[data-pattern]").first().getByRole("button", { name: "Edit" }).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: "I'm here. You are not alone." })).toBeVisible();
  await button(page, "Not now").click();
  await expect(page.getByText("The hotline is here if you need it.")).toBeVisible();
  await expectHotline(page);
  await page.getByRole("link", { name: "My notes" }).click();
  await expect(page).toHaveURL("/notes");
  await expectHotline(page);
});

test("a risky line in the setup question still brings the hotline", async ({ page }) => {
  await page.goto("/");
  await button(page, "Start").click();
  await button(page, "Okay, I understand").click();
  await button(page, "Skip").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: "I'm here. You are not alone." })).toBeVisible();
  await button(page, "Not now").click();
  await expectHotline(page);
});

test("an open note leaves room for the answers on a short phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await start(page);
  await button(page, "Tell me more").click();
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
  await button(page, "Tell me more").click();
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
  await expect(page.getByRole("link", { name: "Open Ana’s inbox" })).toBeVisible();
  await page.goto("/");
  await start(page);
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await button(page, /^Approve and send/).click();
  await expect(page.getByText(/Sent to (your doctor|Dr\. Lim)/).first()).toBeVisible();
  await page.route("**/api/care", (route) => route.fulfill({ status: 500, body: "" }));
  await page.goto("/doctor");
  const notice = page.getByText("Can't refresh right now.");
  await expect(notice).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  const title = (await page.getByRole("heading", { name: "Before you see Ana" }).boundingBox())!;
  expect((await notice.boundingBox())!.y).toBeGreaterThan(title.y);
});

test("the reply after the safety screen is in view on a long page too", async ({ page }) => {
  await start(page);
  await page.goto("/notes");
  const own = page.getByRole("region", { name: "Anything else you want Dr. Lim to know?" });
  await own.getByRole("button").click();
  await own.getByRole("textbox").fill("hindi ko na kaya");
  await own.getByRole("button", { name: "Save", exact: true }).click();
  await button(page, "Yes, please").click();
  await expect(page.getByRole("heading", { name: "What Dr. Lim will see" })).toBeVisible();
  const reply = page.getByRole("status").filter({ hasText: "Your request is logged" });
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(reply).toBeInViewport({ ratio: 1 });
    expect((await page.locator("header").first().boundingBox())!.y).toBe(0);
  }
});

test("the leave dialog has the focus ring for light areas", async ({ page }) => {
  await page.goto("/");
  await start(page);
  await page.evaluate(() => {
    const dialog = document.createElement("dialog");
    dialog.innerHTML = "<button>Probe</button>";
    document.querySelector("header.bg-deep")!.append(dialog);
    dialog.showModal();
  });
  await page.keyboard.press("Tab");
  const probe = page.getByRole("button", { name: "Probe" });
  await probe.focus();
  expect(await probe.evaluate((el) => getComputedStyle(el).outlineColor)).toBe("rgb(20, 60, 47)");
});

test("nothing smiles after a hard answer", async ({ page }) => {
  await start(page);
  const quiet = page.getByRole("region", { name: "No question for now" });
  const answer = async (word: string) => {
    for (;;) {
      await button(page, word).click();
      await button(page, "Done").click();
      await expect(button(page, word).or(quiet)).toBeVisible();
      if (await quiet.isVisible()) return;
    }
  };
  await answer("Hard");
  await expect(quiet.locator("svg .stroke-ink")).toHaveCount(0);
});

test("a focused button scrolls in clear of the hotline", async ({ page }) => {
  await start(page);
  const bar = (await page.getByRole("complementary", { name: "Crisis hotline" }).boundingBox())!;
  const padding = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom));
  await expect.poll(padding).toBeGreaterThanOrEqual(bar.height);
});

test("doctor: the latest days stay in one row at every width", async ({ page }) => {
  await start(page);
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await button(page, /^Approve and send/).click();
  await expect(page.getByText(/Sent to (your doctor|Dr\. Lim)/).first()).toBeVisible();
  await page.goto("/doctor");
  const days = page.getByRole("list", { name: "Two weeks" }).getByRole("listitem");
  for (const width of [360, 900, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(days.first()).toBeVisible();
    const tops = await days.evaluateAll((items) => items.map((li) => li.getBoundingClientRect().top));
    expect(tops.length).toBeGreaterThanOrEqual(6);
    expect(new Set(tops).size, `one row at ${width}`).toBe(1);
    await expectFits(page);
  }
});

const running = (page: Page) =>
  page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && !(a.effect as KeyframeEffect).pseudoElement).length);

test("the safety screen never animates", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Hard").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^1553/ })).toBeInViewport({ ratio: 1 });
  expect(await page.locator("main").evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test("with reduced motion nothing runs and every screen is complete", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(button(page, "Start")).toBeVisible();
  expect(await running(page)).toBe(0);
  await start(page);
  for (const path of ["/", "/notes", "/ai-view", "/learned", "/phq", "/tour", "/doctor"]) {
    await page.goto(path);
    await expect(page.getByRole("heading").first()).toBeVisible();
    expect(await running(page), path).toBe(0);
    const faded = await page.locator("main").first().evaluate((el) => [...el.querySelectorAll("*")].filter((x) => getComputedStyle(x).opacity === "0" && x.getClientRects().length).length);
    expect(faded, path).toBe(0);
  }
});

test("nothing scrolls sideways while cards slide in", async ({ page }) => {
  await start(page);
  for (const name of ["My notes", "AI view", "Learned", "Check-in"]) {
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
    for (let i = 0; i < 4; i++) {
      await expectFits(page);
      await page.waitForTimeout(80);
    }
  }
});
