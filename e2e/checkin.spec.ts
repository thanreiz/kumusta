import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("one tap saves a check-in, X skips, nothing counts you", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
  await expectFits(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("Okay lang naman.");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Saved." })).toBeVisible();
  await expect(page.getByRole("list", { name: "This week" }).getByRole("listitem").last()).toContainText("Okay");
  await page.getByRole("button", { name: "Done" }).click();
  // The rest of the day is not asked one after another. It waits to be picked.
  await expect(page.getByText("Nothing to ask right now")).toBeVisible();
  const also = page.getByRole("region", { name: "Also today" });
  await expectFits(page);
  await also.getByRole("button", { name: /Sunday mass/ }).click();
  await expect(page.getByRole("heading", { name: "How was your Sunday mass?" })).toBeFocused();
  await expect(also).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "How was your Sunday mass?" })).toBeVisible();
  await page.getByRole("button", { name: "Skip this check-in" }).click();
  await page.reload();
  await expect(page.getByText("Nothing to ask right now")).toBeVisible();
  await expect(page.getByText(/streak|score|missed/i)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("demo clock jumps to the end of an event", async ({ page }) => {
  await start(page);
  await page.goto("/tour");
  await page.getByLabel("Jump to the end of an event").selectOption("2026-12-28T09:00:00+08:00");
  await expect(page.getByRole("heading", { name: "How was your commute to work?" })).toBeVisible();
});

// specs/care-look.md and the approved mockup.
test("the question and its answers are in view above the hotline", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page);
  const card = (await page.getByRole("region", { name: "Check-in" }).boundingBox())!;
  const hotline = (await page.getByRole("complementary", { name: "Crisis hotline" }).boundingBox())!;
  expect(card.y + card.height).toBeLessThanOrEqual(hotline.y);
});

test("a day in the week opens what was said then, right under it", async ({ page }) => {
  await start(page);
  const friday = page.getByRole("button", { name: "Friday 25, Hard" });
  await friday.click();
  const note = page.getByRole("region", { name: "That day" });
  await expect(note).toContainText("Lunch with Tita Liza");
  await expect(note).toContainText("Hard, Friday at 3:00 PM");
  await expect(friday).toHaveAttribute("aria-expanded", "true");
  // The question of today stays, and the whole note comes above the hotline.
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
  const hotline = page.getByRole("complementary", { name: "Crisis hotline" });
  await expect(async () => {
    const [a, b] = [(await note.boundingBox())!, (await hotline.boundingBox())!];
    expect(a.y + a.height).toBeLessThanOrEqual(b.y);
  }).toPass({ timeout: 4000 });
  await expectFits(page);

  await page.getByRole("button", { name: "Monday 21, Okay" }).click();
  await expect(note).toContainText("Commute home");
  await expect(note).not.toContainText("Tita Liza");
  await expect(friday).toHaveAttribute("aria-expanded", "false");
  await note.getByRole("button", { name: "Close" }).click();
  await expect(note).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Monday 21, Okay" })).toBeFocused();
  // The day itself closes it too.
  await friday.click();
  await expect(note).toBeVisible();
  await friday.click();
  await expect(note).toHaveCount(0);
});

test("the text field has a way back, and the words typed so far are kept", async ({ page }) => {
  await start(page);
  const more = page.getByRole("button", { name: "Tell me more" });
  const back = page.getByRole("button", { name: "Back", exact: true });
  await more.click();
  expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await back.click();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(more).toBeFocused();
  await expect(page.getByRole("region", { name: "Your week" })).toBeVisible();

  await more.click();
  await page.getByRole("textbox").fill("Sinigang with my sister");
  await back.click();
  const card = page.getByRole("region", { name: "Check-in" });
  await expect(card).toContainText("“Sinigang with my sister”");
  await expect(card).toContainText("Tap an answer to save it.");
  await expectFits(page);
  await page.getByRole("button", { name: "Edit your line" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Sinigang with my sister");
  await back.click();
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await expect(page.getByRole("region", { name: "Saved" })).toContainText("“Sinigang with my sister”");
});

test("going back still checks the words for risk", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("I want to die");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByText("You are not alone", { exact: false }).first()).toBeVisible();
});

test("a past day with several check-ins is a list, and each opens to its words", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("Sinigang with my sister");
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: /Sunday mass/ }).click();
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Saved." })).toBeVisible();
  // Back to a Saturday that is as full, in the same week.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("kumusta:v3")!);
    s.entries = s.entries.map((e: { eventId: string; at: string }) => (["e16", "e17"].includes(e.eventId) ? { ...e, at: e.eventId === "e17" ? "2026-12-26T19:45:00+08:00" : "2026-12-26T10:00:00+08:00" } : e));
    localStorage.setItem("kumusta:v3", JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole("button", { name: /^Saturday 26/ }).click();
  const day = page.getByRole("region", { name: "That day" });
  await expect(day.getByRole("heading")).toHaveText("Saturday, 3 check-ins");
  await expect(day.getByRole("listitem").first()).toContainText("Sunday mass");
  const dinner = day.getByRole("button", { name: /Dinner/ });
  const opened = (await dinner.getAttribute("aria-expanded")) === "true";
  if (!opened) await dinner.click();
  await expect(day).toContainText("Sinigang with my sister");
  await dinner.click();
  await expect(day).not.toContainText("Sinigang with my sister");
  // Nothing was written after the mass, so there is nothing to open.
  await expect(day.getByRole("button", { name: /Sunday mass/ })).toHaveCount(0);
  await expectFits(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expectFits(page);
});
