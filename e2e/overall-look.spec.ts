import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

// specs/overall-look.md
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kumusta:v3")!).entries.at(-1));

test("the question after a tap follows the answer, and its line is saved", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(button(page, "Tell me more")).toBeVisible();
  await button(page, "Okay").click();
  await expect(page.getByRole("heading", { name: "Saved. Dinner was okay." })).toBeVisible();
  await button(page, "Write my own").click();
  await page.getByRole("textbox", { name: "How was your appetite?" }).fill("Just tired.");
  await button(page, "Save").click();
  await expect(page.getByRole("region", { name: "Saved" })).toContainText("Just tired.");
  expect(await entry(page)).toMatchObject({ tap: "okay", line: "Just tired." });
  await expectFits(page);
  expect(errors).toEqual([]);
});

test("Change brings the answers back and keeps the line", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("Long table.");
  await button(page, "Hard").click();
  const saved = page.getByRole("region", { name: "Saved" });
  await expect(saved.getByText("Good", { exact: true })).toHaveCount(0);
  await button(page, "Change").click();
  await button(page, "Good").click();
  await expect(page.getByRole("heading", { name: "Saved. Dinner was good." })).toBeVisible();
  expect(await entry(page)).toMatchObject({ tap: "good", line: "Long table." });
});

test("a serious line after the tap opens the safety screen", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Write my own").click();
  await page.getByRole("textbox").fill("I want to kill myself");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
});

test("words typed and left with Done are kept and checked", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Write my own").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Done").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
});

test("the doctor sees the first starter with its face, and two weeks of days", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("It was fine. I'm really tired.");
  await button(page, "Okay").click();
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await button(page, /^Approve and send/).click();
  await expect(page.getByText(/Sent to (your doctor|Dr\. Lim)/).first()).toBeVisible();
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/doctor");
    const first = page.getByRole("region", { name: "Conversation starters" }).getByRole("listitem").first();
    await expect(first.locator("mark").first()).toHaveText("I'm really tired");
    await expect(first.getByText("Okay", { exact: true })).toBeVisible();
    const days = page.getByRole("list", { name: "Two weeks" }).getByRole("listitem");
    await expect(days).toHaveCount(12);
    await expect(days.last()).toContainText("Sun, Dec 27: Okay");
    await expectFits(page);
  }
});

test("the rectangle behind the tab slides to the next one", async ({ page }) => {
  await start(page);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    // Slow it down, so it is caught on the way.
    await page.evaluate(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (frames, options) {
        return animate.call(this, frames, this.matches("[data-mark]") ? { ...(options as object), duration: 3000 } : options);
      };
    });
    const nav = page.getByRole("navigation", { name: "Main" });
    const from = (await nav.getByRole("link", { name: "Check-in" }).boundingBox())!;
    const to = (await nav.getByRole("link", { name: "Learned" }).boundingBox())!;
    await nav.getByRole("link", { name: "Learned" }).click();
    const mark = nav.locator("[data-mark]");
    const x = async () => (await mark.boundingBox())?.x ?? NaN; // none for a moment while the tab changes
    await expect.poll(async () => (await x()) > from.x + 5 && (await x()) < to.x - 5, { intervals: [50] }).toBe(true);
    await expect.poll(async () => Math.abs((await x()) - (await nav.getByRole("link", { name: "Learned" }).boundingBox())!.x), { timeout: 6000 }).toBeLessThan(1); // where the tab is now: bold text made it wider
    await expect(mark).toHaveCount(1);
  }
});

test("small screens show their hand-drawn picture, hidden from screen readers", async ({ page }) => {
  const errors = watchConsole(page);
  for (const [path, name] of [["/inbox", "sitting"], ["/join", "laying"], ["/doctor", "sitting-reading"]]) {
    await page.goto(path);
    const picture = page.locator(`main img[src*="/${name}."]`);
    await expect(picture).toHaveAttribute("alt", "");
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expectFits(page);
  }
  expect(errors).toEqual([]);
});

test("the clock is only on How it works, and the visit card leads to the notes", async ({ page }) => {
  await start(page);
  for (const path of ["/", "/notes", "/ai-view", "/learned"]) {
    await page.goto(path);
    await expect(page.getByRole("complementary", { name: "Crisis hotline" })).toBeVisible();
    await expect(page.getByText(/Clock:|Set to 8 PM/)).toHaveCount(0);
  }
  await page.goto("/");
  await page.getByRole("link", { name: /Your next visit with Dr\. Lim/ }).click();
  await expect(page).toHaveURL("/notes");
  await page.goto("/tour");
  await page.getByRole("button", { name: /8 PM/ }).click();
  await expect(page).toHaveURL("/");
});

// specs/deeper-questions.md
test("one tap says more than okay, and one deeper question follows", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await button(page, "Okay").click();
  const answers = page.getByRole("group", { name: "How was your appetite?" }).getByRole("button");
  await expect(answers).toHaveCount(4);
  for (const box of await answers.all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expectFits(page);
  await button(page, "I was too tired to enjoy it.").click();
  expect(await entry(page)).toMatchObject({ tap: "okay", line: "I was too tired to enjoy it." });
  const deeper = button(page, "What took most of your energy today?");
  await expect(deeper).toBeFocused();
  await expect(button(page, "Don't bring this up again")).toHaveCount(0);
  await deeper.click();
  const box = page.getByRole("textbox", { name: "What took most of your energy today?" });
  await expect(box).toHaveValue("I was too tired to enjoy it. ");
  await box.pressSequentially("Two deadlines.");
  await button(page, "Save").click();
  await expect(page.getByRole("region", { name: "Saved" })).toContainText("“I was too tired to enjoy it. Two deadlines.”");
  await expect(button(page, "Edit your line")).toBeVisible();
  expect(errors).toEqual([]);
});

test("an evening with nothing planned asks about the day, once", async ({ page }) => {
  await start(page);
  await page.goto("/tour");
  await button(page, "Go to an evening with nothing planned").click();
  await expect(page.getByRole("heading", { name: "How was your day?" })).toBeVisible();
  await expectFits(page);
  await button(page, "Hard").click();
  await expect(page.getByRole("heading", { name: "Saved. Your day was hard." })).toBeVisible();
  await button(page, "I barely slept.").click();
  await button(page, "Done").click();
  await expect(page.getByText("Nothing to ask right now")).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByRole("region", { name: "How the day went" })).toContainText("I barely slept.");
});
