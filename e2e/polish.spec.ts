import { expect, test, type Page } from "@playwright/test";
import { begin, expectFits, start, watchConsole } from "./helpers";

const large = (page: Page) => page.evaluate(() => (document.documentElement.style.fontSize = "200%"));

test("consent: the button is in view above the hotline without scrolling", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Before we start" })).toBeVisible();
  for (const fact of [/titles and times/, /Only what you approve/, /names and places are replaced/, /on-duty clinic staff are alerted/, /24 hours/, /made-up details, not private/, /remove anything first/]) {
    await expect(page.getByText(fact)).toBeVisible();
  }
  const button = (await page.getByRole("button", { name: "Okay, I understand" }).boundingBox())!;
  const hotline = (await page.getByRole("complementary", { name: "Crisis hotline" }).boundingBox())!;
  expect(button.y + button.height).toBeLessThanOrEqual(hotline.y);
  await expectFits(page);
});

test("notes: a row opens to three actions that are easy to tap", async ({ page }) => {
  await start(page);
  await page.getByRole("link", { name: "My notes" }).click();
  const rows = page.getByRole("region").filter({ has: page.locator("h3") }).filter({ hasNot: page.locator("h2") });
  await expect(rows).toHaveCount(11);
  await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(0);
  for (const row of [rows.first(), rows.last()]) {
    await row.getByRole("heading").getByRole("button").click();
    const boxes = await Promise.all(["Talk about this first", "Edit", "Remove"].map(async (name) => (await row.getByRole("button", { name, exact: true }).boundingBox())!));
    for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(boxes[1].y - boxes[2].y)).toBeLessThan(2);
  }
  const star = rows.last().getByRole("button", { name: "Talk about this first" });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("region", { name: "Talk about first" })).toContainText("Packed MRT, two hours before I got home.");
  await expect(page.getByText("What do you want to say about this?")).toBeVisible();
  await page.getByText("Exact words Dr. Lim gets").click();
  await expect(page.getByText(/They marked this as what they most want to talk about/)).toBeVisible();
  await expectFits(page);
});

test("notes: with 200% text the approve button is at the end, not floating, and works", async ({ page }) => {
  await start(page);
  await page.goto("/tour");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  const approve = page.getByRole("button", { name: /^Approve and send/ });
  await expect(approve).toBeInViewport();
  await large(page);
  await expect(approve).not.toBeInViewport();
  await expectFits(page);
  await approve.click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();
});

test("AI view: a check-in with nothing replaced is shown once", async ({ page }) => {
  await start(page, "/ai-view");
  const same = page.getByRole("region", { name: "Christmas Eve dinner" });
  await expect(same).toContainText("Nothing to replace");
  await expect(same.getByText("They all looked happy. I just felt not myself.")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Coffee with Migs" })).toContainText("The AI sees");
});

test("demo: works from a fresh browser in any order", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/tour");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("More than “I’m okay”.");
  await expect(page.getByRole("link", { name: "Kumusta" })).toBeVisible();
  await expect(page.getByText("sample people", { exact: false }).first()).toBeVisible();
  await expectFits(page);

  await page.getByRole("button", { name: "Open the doctor page" }).click();
  await expect(page.getByText("No patient yet.", { exact: false })).toBeVisible();

  await page.goto("/tour");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await begin(page);
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();

  await page.goto("/tour");
  await page.getByRole("link", { name: "Try it on two devices" }).click();
  await expect(page.getByRole("button", { name: "Invite patient" })).toBeInViewport();

  await page.goto("/tour");
  await page.getByRole("button", { name: "Start as Ana" }).click();
  await expect(page.getByRole("heading", { name: "Kumusta?" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the demo tour is offered on the opener, but not over an accepted invite", async ({ page }) => {
  await page.goto("/");
  const tour = page.getByRole("link", { name: "See how it works" });
  await expect(tour).toBeVisible();
  await page.evaluate(() => localStorage.setItem("kumusta:pending:v1", "a".repeat(32)));
  await page.reload();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
  await expect(tour).toHaveCount(0);
});
