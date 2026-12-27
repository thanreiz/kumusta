import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

// specs/overall-look.md
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kumusta:v3")!).entries.at(-1));

test("the question after a tap follows the answer, and its line is saved", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(button(page, "Tell me more")).toBeVisible();
  await button(page, "Okay").click();
  await expect(page.getByRole("heading", { name: "Saved. Dinner was okay." })).toBeVisible();
  await button(page, "What kind of okay?").click();
  await page.getByRole("textbox", { name: "What kind of okay?" }).fill("Just tired.");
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
  await button(page, "What kind of okay?").click();
  await page.getByRole("textbox").fill("I want to kill myself");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
});

test("words typed and left with Done are kept and checked", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "What kind of okay?").click();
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
  await button(page, "Approve and show my doctor").click();
  await expect(page.getByText(/Sent to (your doctor|Dr\. Lim)/).first()).toBeVisible();
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/doctor");
    const first = page.getByRole("region", { name: "Conversation starters" }).getByRole("listitem").first();
    await expect(first.locator("mark")).toHaveText("I'm really tired");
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
    await expect.poll(async () => Math.abs((await x()) - to.x), { timeout: 6000 }).toBeLessThan(6);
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
