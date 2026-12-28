import { expect, test } from "@playwright/test";
import { expectFits, inNote, openAll, start } from "./helpers";

// Doctors use a computer.
const computer = { width: 1280, height: 800 };

async function ready(page: import("@playwright/test").Page) {
  await start(page);
  await page.goto("/notes");
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await inNote(page.getByRole("region", { name: "Lunch with Tita Liza" }), "Talk about this first");
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
  await page.goto("/doctor");
  await expect(page.getByRole("heading", { level: 1, name: "Before you see Ana" })).toBeVisible();
}

test("the first question's words show without scrolling, and Finish consult comes last", async ({ page }) => {
  await page.setViewportSize(computer);
  await ready(page);
  const first = page.getByRole("region", { name: "Conversation starters" });
  await expect(first.getByText("I cried in the restroom").first()).toBeInViewport({ ratio: 1 });
  await openAll(page);
  const top = async (name: string) => (await page.getByRole("region", { name }).boundingBox())!.y;
  expect(await top("All shared check-ins")).toBeLessThan(await top("After the consult"));
  await expectFits(page);
});

test("a question marked as talked about stays in its place", async ({ page }) => {
  await ready(page);
  await openAll(page);
  const items = page.getByRole("list", { name: "More things to ask" }).locator("> li");
  const before = await items.allInnerTexts();
  await items.nth(1).getByRole("button", { name: "Talked about" }).click();
  await expect(items.nth(1).getByRole("button", { name: "Talked about" })).toHaveAttribute("aria-pressed", "true");
  expect(await items.allInnerTexts()).toEqual(before);
});

test("inviting another phone waits behind a closed row once there are notes", async ({ page }) => {
  await ready(page);
  await expect(page.getByRole("button", { name: "Invite patient" })).toBeHidden();
  await page.getByText("Is Ana on another phone?").click();
  await expect(page.getByRole("button", { name: "Invite patient" })).toBeVisible();
});

test("the doctor and staff pages fit at 200% text", async ({ page }) => {
  await ready(page);
  for (const path of ["/doctor", "/staff"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await expectFits(page);
  }
});

test("an empty staff log does not sound like an all-clear", async ({ page }) => {
  await start(page);
  await page.goto("/staff");
  await expect(page.getByText("No clinic is connected yet, so nobody is contacted.")).toBeVisible();
  await expect(page.getByText("No alerts logged. Kumusta can miss things.")).toBeVisible();
  await expect(page.getByText("No requests logged.")).toBeVisible();
});

test("the page opens with a summary, and each line opens the check-ins it counted", async ({ page }) => {
  await ready(page);
  const summary = page.getByRole("region", { name: "Summary" });
  await expect(summary.getByRole("heading")).toHaveText(/^\d+ of \d+ check-ins felt hard$/);
  await expect(page.getByRole("region", { name: "All shared check-ins" })).toBeHidden();
  await expect(page.getByRole("list", { name: "More things to ask" })).toBeHidden();
  const [hard] = (await summary.getByRole("heading").innerText()).match(/\d+/)!;
  const rows = summary.getByRole("listitem");
  await expect(rows).toHaveCount(0);
  await summary.getByText(/^Hard:/).click();
  await expect(rows).toHaveCount(Number(hard));
  await summary.getByText(/^Hard:/).click();
  await expect(rows).toHaveCount(0);
  const [times] = (await summary.getByText(/the tap and the words differ/).innerText()).match(/\d+/)!;
  await summary.getByText(/the tap and the words differ/).click();
  await expect(rows).toHaveCount(Number(times));
  await expect(summary.locator("mark").first()).toBeVisible();
  await expectFits(page);
});

test("the starred note is the one to start with", async ({ page }) => {
  await page.setViewportSize(computer);
  await ready(page);
  const first = page.getByRole("region", { name: "Conversation starters" });
  await expect(first.getByRole("heading", { name: "Ana wants to talk about this" })).toBeVisible();
  await expect(first.getByText("Start there?")).toBeVisible();
  await expect(first.getByRole("button", { name: "Talked about" })).toBeInViewport();
});

test("the starred note says everything once", async ({ page }) => {
  await ready(page);
  const first = page.getByRole("region", { name: "Conversation starters" });
  for (const once of [/I cried in the restroom/, /wants to talk about this/, /Lunch with/]) await expect(first.getByText(once)).toHaveCount(1);
  await expect(first).not.toContainText("They marked this");
  await expect(first.getByText("Why this?")).toHaveCount(0);
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expectFits(page);
    expect((await first.getByRole("button", { name: "Talked about" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test("a starred check-in with no words still names its event", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: /^Okay/ }).click();
  await page.goto("/notes");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await inNote(page.getByRole("region", { name: "Dinner", exact: true }), "Talk about this first");
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await page.getByRole("button", { name: "Next: Dr. Lim’s page" }).click();
  const first = page.getByRole("region", { name: "Conversation starters" });
  await expect(first.getByRole("heading", { name: "Ana wants to talk about this" })).toBeVisible();
  await expect(first).toContainText("most want to talk about: Dinner.");
});
