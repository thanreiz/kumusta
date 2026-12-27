import { expect, test } from "@playwright/test";
import { expectFits, inNote, start } from "./helpers";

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
  await ready(page);
  const first = page.getByRole("region", { name: "Conversation starters" }).getByRole("listitem").first();
  await expect(first.getByText("I cried in the restroom").first()).toBeInViewport({ ratio: 1 });
  const top = async (name: string) => (await page.getByRole("region", { name }).boundingBox())!.y;
  expect(await top("All shared check-ins")).toBeLessThan(await top("After the consult"));
  await expectFits(page);
});

test("a question marked as talked about stays in its place", async ({ page }) => {
  await ready(page);
  const items = page.getByRole("region", { name: "Conversation starters" }).locator("ol").first().locator("> li");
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
