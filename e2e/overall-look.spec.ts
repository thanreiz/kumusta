import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole, settled } from "./helpers";

// specs/overall-look.md
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const entry = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kumusta:v3")!).entries.at(-1));

test("the question after a tap follows the answer, and its line is saved", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(button(page, "Tell me more")).toBeVisible();
  await button(page, "Okay").click();
  await expect(page.getByRole("heading", { name: "Saved. Dinner was okay." })).toBeVisible();
  await button(page, "Something else").click();
  await page.getByRole("textbox", { name: "Some meals are just meals. Tell me how it went." }).fill("Just tired.");
  await button(page, "Save").click();
  await expect(page.getByRole("region", { name: "Saved" })).toContainText("Just tired.");
  expect(await entry(page)).toMatchObject({ tap: "okay", line: "Just tired." });
  await expectFits(page);
  expect(errors).toEqual([]);
});

test("another face replaces the answer and keeps her own line", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("Long table.");
  await button(page, "Hard").click();
  await expect(button(page, "Hard")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Good").click();
  await expect(page.getByRole("heading", { name: "Saved. Dinner was good." })).toBeVisible();
  expect(await entry(page)).toMatchObject({ tap: "good", line: "Long table." });
});

test("a ready answer goes with the face it was picked under", async ({ page }) => {
  await start(page);
  await button(page, "Hard").click();
  await button(page, "I could barely eat.").click();
  expect(await entry(page)).toMatchObject({ tap: "hard", line: "I could barely eat." });
  await button(page, "Good").click();
  await expect(button(page, "The food was really good.")).toBeVisible();
  expect(await entry(page)).toMatchObject({ tap: "good" });
  expect(await entry(page)).not.toHaveProperty("line");
});

test("a serious line after the tap opens the safety screen", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Something else").click();
  await page.getByRole("textbox").fill("I want to kill myself");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
});

test("words typed and left with Done are kept and checked", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Something else").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Done").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
});

test("the doctor sees the first starter with its face", async ({ page }) => {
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
    const first = page.getByRole("region", { name: "Conversation starters" });
    await expect(first.locator("mark").first()).toHaveText("I'm really tired");
    await expect(first.getByText("Okay", { exact: true })).toBeVisible();
    await expectFits(page);
  }
});

test("the rectangle behind the tab slides to the next one", async ({ page }) => {
  test.slow();
  await start(page);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    // It is stopped halfway as it starts, so the speed of the computer does not matter.
    await page.evaluate(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const a = animate.apply(this, args);
        if (this.matches("[data-mark]")) {
          a.pause();
          a.currentTime = Number(a.effect!.getComputedTiming().duration) / 2;
          (window as unknown as { slide: Animation }).slide = a;
        }
        return a;
      };
    });
    const nav = page.getByRole("navigation", { name: "Main" });
    const from = (await nav.getByRole("link", { name: "Check-in" }).boundingBox())!;
    const to = (await nav.getByRole("link", { name: "Learned" }).boundingBox())!;
    await nav.getByRole("link", { name: "Learned" }).click();
    const mark = nav.locator("[data-mark]");
    const x = async () => (await mark.boundingBox())?.x ?? NaN; // none for a moment while the tab changes
    await expect.poll(async () => ((await x()) > from.x + 5 && (await x()) < to.x - 5), { timeout: 20_000 }).toBe(true);
    await page.evaluate(() => (window as unknown as { slide: Animation }).slide.play());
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
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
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
  const answers = page.getByRole("group", { name: "Some meals are just meals. Tell me how it went." }).getByRole("button");
  await expect(answers).toHaveCount(5);
  await settled(page);
  for (const box of await answers.all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(43.9);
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
  await expect(page.getByRole("heading", { name: "Your day was hard." })).toBeVisible();
  await button(page, "I barely slept.").click();
  await button(page, "Done").click();
  await expect(page.getByText("Nothing to ask right now")).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByRole("region", { name: "How the day went" })).toContainText("I barely slept.");
});

async function untilNothingToAsk(page: Page) {
  await start(page);
  for (let i = 0; i < 6 && !(await page.getByText("Nothing to ask right now").count()); i++) {
    await button(page, "Okay").click();
    await button(page, "Done").click();
    await expect(button(page, "Done")).toHaveCount(0);
  }
}

test("nothing to ask: every space in the green top is the same", async ({ page }) => {
  await untilNothingToAsk(page);
  const top = page.getByRole("region", { name: "No question for now" });
  await expect(top).toBeVisible();
  // It eases to its height first.
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.id === "glide").length)).toBe(0);
  const boxes = await top.locator("p, h2, button").evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => [r.top, r.bottom]));
  expect(boxes).toHaveLength(4);
  const end = await top.evaluate((el) => el.getBoundingClientRect().bottom);
  const gaps = [...boxes.slice(1).map(([start], i) => start - boxes[i][1]), end - boxes[3][1]];
  for (const gap of gaps) expect(Math.abs(gap - 24)).toBeLessThan(1);
  await expectFits(page);
});

/** Where the green ends, where the week starts and ends, and where the next card starts, step by step after pressing a button. */
const follow = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const at = () => {
      const week = document.querySelector("section[data-week]")!;
      const [green, card, next] = [document.querySelector("[data-band]")!, week, week.nextElementSibling!].map((el) => el.getBoundingClientRect());
      return { green: green.bottom, week: card.top, height: card.height, gap: next.top - card.bottom };
    };
    const seen = [at()];
    // Each motion is stopped as it starts and then moved by hand, so the speed of the computer does not matter.
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      a.pause();
      return a;
    };
    [...document.querySelectorAll("button")].find((b) => b.innerText.includes(name))!.click();
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    await frame();
    const moving = document.getAnimations().filter((a) => a.effect!.getComputedTiming().iterations !== Infinity);
    for (const a of moving) a.pause();
    for (const time of [0, 60, 120, 180, 240, 300, 360]) {
      for (const a of moving) a.currentTime = time;
      seen.push(at());
    }
    Element.prototype.animate = animate;
    for (const a of moving) a.finish();
    await frame();
    await frame();
    seen.push(at());
    return seen;
  }, name);
type Seen = Awaited<ReturnType<typeof follow>>;

/** It ends somewhere else, does not start with a jump, and is seen on the way. */
function eases(seen: Seen, what: keyof Seen[number]) {
  const [first, last] = [seen[0][what], seen.at(-1)![what]];
  const way = Math.abs(first - last);
  expect(way).toBeGreaterThan(20);
  expect(Math.abs(seen[1][what] - first)).toBeLessThan(way / 2);
  expect(seen.some((s) => Math.abs(s[what] - first) > way / 5 && Math.abs(s[what] - last) > way / 5)).toBe(true);
}

test("the green top and the cards under it ease to a new size instead of jumping", async ({ page }) => {
  await untilNothingToAsk(page);
  await page.waitForTimeout(1200);
  for (const name of ["Fri", "Fri"]) {
    const seen = await follow(page, name);
    eases(seen, "height");
    // The next card keeps its distance the whole way.
    for (const s of seen) expect(Math.abs(s.gap - 12)).toBeLessThan(1);
    await page.waitForTimeout(500);
  }
  for (const name of ["Check in anyway", "Close"]) {
    const seen = await follow(page, name);
    eases(seen, "green");
    eases(seen, "week");
    await page.waitForTimeout(300);
  }
});

test("with less motion a new size is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await page.waitForTimeout(300);
  const seen = await follow(page, "Fri");
  expect(new Set(seen.slice(2).map((s) => s.height)).size).toBe(1);
});

test("after an answer nothing lies over the new buttons, not even for a moment", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1200);
  const covered = await page.evaluate(async () => {
    const find = (words: string) => [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === words);
    find("Okay")!.click();
    let count = 0;
    const start = performance.now();
    while (performance.now() - start < 600) {
      await new Promise(requestAnimationFrame);
      const button = find("Something else")?.getBoundingClientRect();
      const week = document.querySelector("section[data-week]")!.getBoundingClientRect();
      if (button && week.top < button.bottom) count++;
    }
    return count;
  });
  expect(covered).toBe(0);
});

test("Skip sits beside the time, also while typing, so no row is left empty", async ({ page }) => {
  await start(page);
  const middle = async (it: ReturnType<typeof button>) => {
    const box = (await it.boundingBox())!;
    return box.y + box.height / 2;
  };
  const beside = () =>
    expect(async () => {
      expect(Math.abs((await middle(button(page, "Skip this check-in"))) - (await middle(page.getByText("Today, 7:30 PM"))))).toBeLessThan(2);
    }).toPass({ timeout: 3000 });
  await beside();
  await button(page, "Tell me more").click();
  await beside();
  await expect(page.getByText("Good evening, Ana")).toBeVisible();
  // The hint fits on one line.
  expect((await page.getByText("One line, if you like.").boundingBox())!.height).toBeLessThan(26);
});

/** Where the green and the visit card are, how much of the text field shows, step by step after pressing a button. */
const followField = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const at = () => {
      const field = document.querySelector("textarea");
      return {
        green: document.querySelector("[data-band]")!.getBoundingClientRect().bottom,
        visit: document.querySelector('[data-glide] > a[href="/notes"]')!.getBoundingClientRect().top,
        faces: document.querySelector("[data-band] + div")!.getBoundingClientRect().top,
        shown: field ? Number(getComputedStyle(field.closest('[class*="drop-in"]')!).opacity) : -1,
      };
    };
    const seen = [at()];
    // Each motion is stopped as it starts and then moved by hand, so the speed of the computer does not matter.
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const a = animate.apply(this, args);
      a.pause();
      return a;
    };
    // The field fades in by CSS, which would be over before a slow computer has drawn two frames.
    const hold = document.head.appendChild(document.createElement("style"));
    hold.textContent = "* { animation-play-state: paused !important }";
    [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === name)!.click();
    const frame = () => new Promise(requestAnimationFrame);
    await frame();
    await frame();
    const moving = document.getAnimations().filter((a) => a.effect!.getComputedTiming().iterations !== Infinity);
    for (const a of moving) a.pause();
    hold.remove();
    for (const time of [0, 60, 120, 180, 240, 300, 360]) {
      for (const a of moving) a.currentTime = time;
      seen.push(at());
    }
    Element.prototype.animate = animate;
    for (const a of moving) a.finish();
    await frame();
    await frame();
    seen.push(at());
    return seen;
  }, name);

test("a text field opens and closes softly: what is above it stands still, what is below eases", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await page.waitForTimeout(1200);
  for (const name of ["Something else", "Back"]) {
    const seen = await followField(page, name);
    for (const what of ["green", "faces"] as const) for (const s of seen) expect(Math.abs(s[what] - seen[0][what])).toBeLessThan(0.5);
    const [first, last] = [seen[0].visit, seen.at(-1)!.visit];
    const way = Math.abs(first - last);
    expect(way).toBeGreaterThan(10);
    expect(Math.abs(seen[1].visit - first)).toBeLessThan(way / 2);
    expect(seen.some((s) => Math.abs(s.visit - first) > way / 5 && Math.abs(s.visit - last) > way / 5)).toBe(true);
    if (name === "Something else") {
      expect(seen.some((s) => s.shown > 0 && s.shown < 1)).toBe(true);
      expect(seen.at(-1)!.shown).toBe(1);
      await expect(page.getByRole("textbox")).toBeFocused();
    }
  }
  await expect(page.getByRole("button", { name: "Something else" })).toBeFocused();
});

test("with less motion the text field is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await page.waitForTimeout(300);
  const seen = await followField(page, "Tell me more");
  expect(new Set(seen.slice(2).map((s) => `${s.green} ${s.visit} ${s.shown}`)).size).toBe(1);
});

test("typing ends the motion, so Save stands still", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await page.waitForTimeout(1200);
  const moving = await page.evaluate(async () => {
    const glides = () => document.getAnimations().filter((a) => a.id === "glide" && a.playState === "running").length;
    [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Something else")!.click();
    await new Promise(requestAnimationFrame);
    const before = glides();
    document.execCommand("insertText", false, "x");
    return [before, glides()];
  });
  expect(moving[0]).toBeGreaterThan(0);
  expect(moving[1]).toBe(0);
});

/** The words that eased in after a button was pressed. */
const easedIn = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const seen = new Set<string>();
    [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === name)!.click();
    const start = performance.now();
    while (performance.now() - start < 500) {
      await new Promise(requestAnimationFrame);
      for (const a of document.getAnimations()) if (a.id === "words") seen.add((a.effect as KeyframeEffect).target!.textContent!.trim());
    }
    return [...seen];
  }, name);

test("words that change ease in, and words that stay the same stand still", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1200);
  const seen = await easedIn(page, "Hard");
  expect(seen).toContain("Saved. Dinner was hard.");
  expect(seen).not.toContain("Good evening, Ana");
  expect(await easedIn(page, "Good")).toEqual(expect.arrayContaining(["Saved. Dinner was good.", "I'm glad. Tell me what made it good."]));
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await easedIn(page, "Done")).toEqual([]);
});

test("the three faces stay after every answer, and one is chosen", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  const saved = page.getByRole("region", { name: "Saved" });
  await expect(saved.locator("[data-chosen]")).toHaveText("Hard");
  for (const face of ["Good", "Okay", "Hard"]) await expect(saved.getByRole("button", { name: face, exact: true })).toBeVisible();
});

test("changing the face moves nothing below the answers", async ({ page }) => {
  await start(page);
  const top = () => page.locator("[data-week]").evaluate((el) => (el as HTMLElement).offsetTop);
  const tops: number[] = [];
  for (const face of ["Good", "Okay", "Hard"]) {
    await button(page, face).click();
    await expect(button(page, face)).toHaveAttribute("aria-pressed", "true");
    tops.push(await top());
  }
  expect(new Set(tops).size).toBe(1);
});

test("nothing flashes between tabs: the green and the cards are solid from the first frame", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1200);
  // Each time a page comes in, keeps the lowest opacity its green top and its cards ever have.
  await page.evaluate(() => {
    const seen: Record<string, number> = {};
    (window as unknown as { seen: typeof seen }).seen = seen;
    const look = () => {
      const main = document.querySelector("main");
      for (const el of main?.querySelectorAll("[data-band], .slides > *") ?? []) {
        let solid = 1;
        for (let up: Element | null = el; up; up = up.parentElement) solid *= Number(getComputedStyle(up).opacity);
        seen[location.pathname] = Math.min(seen[location.pathname] ?? 1, solid);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  for (const [name, path] of [["My notes", "/notes"], ["AI view", "/ai-view"], ["Learned", "/learned"], ["Check-in", "/"]]) {
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await page.waitForTimeout(500);
  }
  expect(await page.evaluate(() => (window as unknown as { seen: Record<string, number> }).seen)).toEqual({ "/": 1, "/notes": 1, "/ai-view": 1, "/learned": 1 });
});

test("the gold lines are drawn when a tab opens, at the same place on each, and stay between questions", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1180, height: 820 });
  // Counted as they start, so a slow computer cannot miss them.
  await page.addInitScript(() => {
    const counted = window as unknown as { drawn: number };
    counted.drawn = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if ((options as KeyframeAnimationOptions).id === "lines") counted.drawn++;
      return animate.call(this, frames, options);
    };
  });
  await start(page);
  const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn);
  const drawing = () => page.evaluate(() => document.getAnimations().filter((a) => a.id === "lines").length);
  const places = new Set<string>();
  const lines = page.locator("[data-band] .gold-lines").last();
  await expect.poll(drawing).toBe(0);
  for (const [name, path] of [["My notes", "/notes"], ["AI view", "/ai-view"], ["Learned", "/learned"], ["Check-in", "/"]]) {
    const before = await drawn();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
    await expect.poll(drawn, { message: name, timeout: 20_000 }).toBeGreaterThan(before);
    await expect(page).toHaveURL(path);
    await expect.poll(drawing, { message: name, timeout: 20_000 }).toBe(0);
    await expect(lines).toBeVisible();
    const box = (await lines.boundingBox())!;
    places.add([box.x, box.y, box.width, box.height].map(Math.round).join());
  }
  expect([...places]).toHaveLength(1);
  const before = await drawn();
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await expect(button(page, "Done")).toBeVisible();
  expect(await drawn()).toBe(before);
});

test("one tab melts into the next, also when tabs are tapped quickly", async ({ page }) => {
  await start(page);
  const tab = (name: string) => page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true });
  const melting = () => page.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement === "::view-transition-new(root)"));
  await tab("My notes").click();
  await expect.poll(melting, { intervals: [20] }).toBe(true);
  await expect.poll(melting).toBe(false);
  await tab("AI view").click();
  await tab("Learned").click();
  await expect(page).toHaveURL("/learned");
  await expect(page.getByRole("heading", { name: "What Kumusta learned" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-melting");
});
