import { expect, test, type Locator, type Page } from "@playwright/test";
import calendar from "../data/calendar.json";
import { begin, inNote, start, watchConsole, openAll, settled } from "./helpers";

/** Mobile browsers widen the window to fit, so compare with the set viewport width. */
const overflow = (page: Page) => page.evaluate((w) => document.documentElement.scrollWidth - w, page.viewportSize()!.width);

const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name });

async function press(target: Locator) {
  await target.focus();
  await target.press("Enter");
}

const button = (page: Page | Locator, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });

async function expectHeading(page: Page, name: string | RegExp) {
  await expect(heading(page, name)).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

test("focus follows the setup steps, a check-in, and the tabs", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await expect(heading(page, "Kumusta?")).toBeVisible();
  await expect(page.locator("body")).toBeFocused();
  await press(button(page, "Start"));
  await expectHeading(page, "Before we start");
  expect(await heading(page, "Before we start").evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
  await press(button(page, "Okay, I understand"));
  await expectHeading(page, /If I don't hear from you/);
  await press(button(page, "Skip"));
  await expectHeading(page, /Anything you want/);
  await press(button(page, "Skip"));
  await expectHeading(page, "Kumusta");

  await press(button(page, "Okay"));
  await expect(heading(page, "Saved.")).toBeFocused();
  await press(button(page, "Done"));
  await expect(heading(page, "Nothing to ask right now. I'm here.")).toBeFocused();

  for (const [tab, title] of [
    ["My notes", "What Dr. Lim will see"],
    ["AI view", "What the AI sees"],
    ["Learned", "What Kumusta learned"],
    ["Check-in", "Kumusta"],
  ]) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await press(page.getByRole("link", { name: tab }));
    await expectHeading(page, title);
  }
  expect(errors).toEqual([]);
});

test("focus is kept when a note is removed, restored, edited or skipped", async ({ page }) => {
  await start(page);
  await press(button(page, "Skip this check-in"));
  await expect(heading(page, "Nothing to ask right now. I'm here.")).toBeFocused();
  await press(page.getByRole("link", { name: "My notes" }));
  const note = page.getByRole("region", { name: "Family dinner" });
  await press(button(note, "Family dinner"));
  await press(button(note, "Remove"));
  await expect(button(note, "Undo")).toBeFocused();
  await press(button(note, "Undo"));
  await expect(note.getByRole("heading")).toBeFocused();
  for (const end of ["Save", "Back"]) {
    await press(button(note, "Edit"));
    await press(button(note, end));
    await expect(note.getByRole("heading")).toBeFocused();
  }
  const about = page.getByRole("region", { name: "Anything else you want Dr. Lim to know?" });
  await press(button(about, "Add something"));
  await press(button(about, "Back"));
  await expect(about.getByRole("heading")).toBeFocused();
});

test("focus follows the questionnaire and the safety screen", async ({ page }) => {
  await start(page);
  await press(button(page, "Good"));
  await press(page.getByRole("link", { name: "Answer", exact: true }));
  await expectHeading(page, "Two questions");
  const question = page.getByRole("region", { name: "Question" }).getByRole("heading");
  await press(button(page, "Several days"));
  await expect(question).toBeFocused();
  await press(button(page, "Back"));
  await expect(question).toBeFocused();
  await press(button(page, "Not at all"));
  await press(button(page, "Not at all"));
  await expect(heading(page, "Thank you")).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toHaveCount(1);

  await press(page.getByRole("link", { name: "Back to check-in" }));
  await button(page, "Check in anyway").click();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await press(button(page, "Hard"));
  await expect(heading(page, /You are not alone/)).toBeFocused();
  await press(button(page, "Not now"));
  await expect(heading(page, "Kumusta")).toBeFocused();
});

test("focus follows accepting an invite, leaving, and the doctor's steps", async ({ browser }) => {
  const doctor = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  const errors = [watchConsole(doctor), watchConsole(patient)];
  await doctor.goto("/doctor");
  await expect(heading(doctor, "Invite Ana")).toBeVisible();
  await expect(doctor.locator("body")).toBeFocused();
  await press(button(doctor, "Invite patient"));
  await expect(heading(doctor, "Ana is invited")).toBeFocused();
  await patient.goto((await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await button(patient, /wants to connect with you/).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await press(button(patient, "Accept"));
  await expect(heading(patient, "Kumusta?")).toBeFocused();
  await begin(patient);
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible({ timeout: 8000 });
  await expect(heading(doctor, "Ana is connected")).toBeFocused();

  await press(button(patient, /Connected to Dr\. Lim/));
  await press(button(patient, "Leave"));
  await expect(heading(patient, "Kumusta")).toBeFocused();

  await press(doctor.getByRole("link", { name: /Staff log/ }));
  await expect(heading(doctor, "Clinic staff log")).toBeFocused();
  expect(errors.flat()).toEqual([]);
});

test("Saved is announced by a region that was already there", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("[role=status]")) el.setAttribute("data-before", "");
  });
  await button(page, "Okay").click();
  await expect(page.locator("[role=status][data-before]").filter({ hasText: "Saved." })).toHaveCount(1);
});

const long = "a".repeat(280);

test("a long word with no spaces wraps everywhere", async ({ page }) => {
  await page.goto("/");
  await button(page, "Start").click();
  await button(page, "Okay, I understand").click();
  await button(page, "Skip").click();
  await page.getByRole("textbox").fill(long);
  await button(page, "Save").click();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill(`tired ${long}`.slice(0, 280));
  await button(page, "Okay").click();
  for (const tab of ["My notes", "AI view", "Learned"]) {
    await page.getByRole("link", { name: tab }).click();
    await expect(page.getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
    expect(await overflow(page), tab).toBeLessThanOrEqual(0);
  }
  await page.getByRole("link", { name: "My notes" }).click();
  await button(page, /jump to the evening before/i).click();
  await inNote(page.getByRole("region", { name: "Dinner", exact: true }), "Talk about this first");
  await button(page, /^Approve and send/).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  expect(await overflow(page), "sent").toBeLessThanOrEqual(0);
  await page.goto("/doctor");
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await openAll(page);
  await page.getByText("Why this?").first().click();
  expect(await overflow(page), "doctor").toBeLessThanOrEqual(0);
  await page.emulateMedia({ media: "print" });
  expect(await overflow(page), "print").toBeLessThanOrEqual(0);
});

const pages = (pdf: Buffer) => pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)!.length;
const margin = { top: "1cm", bottom: "1cm", left: "1cm", right: "1cm" };
const words = "I was tired and alone after the long day, and I kept thinking about everything that still needs doing. ";

/** Every calendar event with the longest line allowed, then approved and printed. */
test("the longest notes print compactly, with nothing cut", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium", "page.pdf is Chromium only");
  await start(page);
  const line = words.repeat(3).slice(0, 280);
  await page.evaluate(
    ([line, events]) => {
      const s = JSON.parse(localStorage.getItem("kumusta:v3")!);
      s.entries = (events as { id: string; end: string }[]).map((e) => ({ eventId: e.id, tap: "okay", at: e.end, line }));
      s.about = line;
      localStorage.setItem("kumusta:v3", JSON.stringify(s));
    },
    [line, calendar] as const,
  );
  await page.goto("/notes");
  await button(page, /jump to the evening before/i).click();
  await inNote(page.getByRole("region", { name: "Dinner", exact: true }), "Talk about this first");
  await button(page, /^Approve and send/).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  await page.goto("/doctor");
  await openAll(page);
  const tap = page.getByRole("region", { name: "All shared check-ins" });
  await expect(tap.getByRole("listitem")).toHaveCount(calendar.length);
  const pdf = await page.pdf({ format: "A4", margin, path: info.outputPath("long.pdf") });
  console.log(`longest notes: ${calendar.length} check-ins print on ${pages(pdf)} page(s)`);
  expect(pages(pdf)).toBeLessThanOrEqual(2);
  await page.emulateMedia({ media: "print" });
  expect(await tap.getByRole("listitem").first().evaluate((el) => getComputedStyle(el).breakInside)).toBe("avoid");
});

/** Ordinary notes with a few long ones: too much for the side column, short of the worst case. */
test("a few long notes still print on one page", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "page.pdf is Chromium only");
  await start(page);
  await page.goto("/notes");
  await button(page, /jump to the evening before/i).click();
  await inNote(page.getByRole("region", { name: "Family dinner" }), "Talk about this first");
  await button(page, /^Approve and send/).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  await page.goto("/doctor");
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  expect(pages(await page.pdf({ format: "A4", margin })), "demo data").toBe(1);
  const line = words.repeat(3).slice(0, 280);
  await page.evaluate((line) => {
    const s = JSON.parse(localStorage.getItem("kumusta:v3")!);
    const mismatched = ["e03", "e06", "e09", "e12", s.approval.topicId];
    for (const e of s.approval.entries) if (mismatched.includes(e.id)) e.line = line;
    s.approval.about = line;
    localStorage.setItem("kumusta:v3", JSON.stringify(s));
  }, line);
  await page.reload();
  await expect(page.getByRole("region", { name: "In the patient's own words" })).toBeVisible();
  const count = pages(await page.pdf({ format: "A4", margin }));
  console.log(`a few long notes print on ${count} page(s)`);
  expect(count).toBe(1);
});

/** Boxes that spill out of their parent or sit on a neighbour. */
const collisions = (items: Locator) =>
  items.evaluateAll((els) => {
    const boxes = els.map((el) => el.getBoundingClientRect());
    const spills = els.filter((el) => el.scrollWidth > el.clientWidth + 1).length;
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)).length;
    return { spills, overlaps };
  });

const big = (page: Page) => page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
const clean = { spills: 0, overlaps: 0 };

test("home holds together at 200% text", async ({ page }) => {
  const check = async (state: string) => {
    await settled(page);
    expect(await overflow(page), state).toBeLessThanOrEqual(0);
    const week = page.getByRole("list", { name: "This week" });
    expect(await collisions(week.getByRole("listitem")), `week, ${state}`).toEqual(clean);
    expect(await collisions(week.locator("li > span[aria-hidden] > *")), `week parts, ${state}`).toEqual(clean);
    expect(await collisions(page.getByRole("navigation", { name: "Main" }).getByRole("link")), `nav, ${state}`).toEqual(clean);
    const hotline = page.getByRole("complementary", { name: "Crisis hotline" });
    expect(await hotline.evaluate((p) => p.getBoundingClientRect().right - p.querySelector("a")!.getBoundingClientRect().right), `hotline, ${state}`).toBeGreaterThanOrEqual(0);
    // The fixed bar must not hide the end of the page. Its new height arrives a frame after the text grows, so this is retried.
    await expect(async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const bar = (await hotline.boundingBox())!;
      const last = (await page.getByRole("main").boundingBox())!;
      expect(last.y + last.height, state).toBeLessThanOrEqual(bar.y + 1);
    }).toPass({ timeout: 3000 });
  };
  await start(page);
  await big(page);
  await check("question");
  const answers = page.getByRole("region", { name: "Check-in" }).getByRole("button", { name: /^(Good|Okay|Hard)$/ });
  expect(await collisions(answers), "answers").toEqual(clean);
  await button(page, "Okay").click();
  await check("saved");
  await button(page, "Done").click();
  await check("after");

  await page.goto("/notes");
  await button(page, /jump to the evening before/i).click();
  const clearOfBar = async (floating: boolean) => {
    await expect(async () => {
      const approve = (await button(page, /^Approve and send/).boundingBox())!;
      const bar = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
      expect(approve.y + approve.height, "approve button above the bar").toBeLessThanOrEqual(bar.y + 1);
      // A control focused by keyboard must scroll in clear of the bar, and of the button while it floats.
      const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom));
      expect(padding).toBeGreaterThanOrEqual(page.viewportSize()!.height - (floating ? approve.y : bar.y));
    }).toPass({ timeout: 3000 });
  };
  await page.evaluate(() => window.scrollTo(0, 0));
  await clearOfBar(true);
  await big(page);
  await button(page, /^Approve and send/).focus();
  await clearOfBar(false);
});

test("field borders are easy to see", async ({ page }) => {
  await page.goto("/");
  await button(page, "Start").click();
  await button(page, "Okay, I understand").click();
  await button(page, "Skip").click();
  const ratio = await page.getByRole("textbox").evaluate((el) => {
    const rgb = (color: string) => {
      const c = document.createElement("canvas").getContext("2d")!;
      c.fillStyle = color;
      c.fillRect(0, 0, 1, 1);
      return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const lum = (color: string) =>
      rgb(color)
        .map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const against = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const border = getComputedStyle(el).borderTopColor;
    return Math.min(against(border, getComputedStyle(el).backgroundColor), against(border, getComputedStyle(document.body).backgroundColor));
  });
  expect(ratio).toBeGreaterThanOrEqual(3);
});

test("large text: the opener and a long event title stay inside", async ({ page }) => {
  await page.goto("/");
  await big(page);
  expect(await overflow(page), "opener").toBeLessThanOrEqual(0);
  await start(page);
  const end = calendar.find((e) => e.title === "Client presentation")!.end;
  await page.evaluate((now) => localStorage.setItem("kumusta:v3", JSON.stringify({ ...JSON.parse(localStorage.getItem("kumusta:v3")!), now, entries: [] })), end);
  await page.reload();
  await big(page);
  const question = page.getByRole("region", { name: "Check-in" }).getByRole("heading");
  await expect(question).toContainText("presentation");
  expect(await question.evaluate((h) => h.closest("section")!.scrollWidth - h.closest("section")!.clientWidth)).toBeLessThanOrEqual(0);
});
