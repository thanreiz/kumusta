import { expect, test } from "@playwright/test";
import { begin, expectFits, inNote, watchConsole, openAll } from "./helpers";

test("three demo moments, end to end", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/tour");
  await expectFits(page);
  await expect(page.getByText("Starts over.")).toHaveCount(0);

  await page.getByRole("button", { name: "Start as Ana" }).click();
  await begin(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("It was fine. I'm really tired.");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "saved" })).toBeVisible();

  await page.goto("/tour");
  await expect(page.getByRole("button", { name: "Start as Ana" })).toHaveAccessibleDescription("Starts over. Clears progress so far.");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await inNote(page.getByRole("region", { name: "Dinner", exact: true }), "Talk about this first");
  await page.getByRole("button", { name: /^Approve and send/ }).click();
  await expect(page.getByText("Sent to Dr. Lim.")).toBeVisible();

  await page.goto("/tour");
  const started = Date.now();
  await page.getByRole("button", { name: "Open the doctor page" }).click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  expect(Date.now() - started).toBeLessThan(15_000);
  await openAll(page);
  const row = page.getByRole("region", { name: "All shared check-ins" }).getByRole("listitem").filter({ hasText: "really tired" });
  await expect(row.filter({ hasText: "It was fine." })).toContainText("Tap and words differ");
  expect(errors).toEqual([]);
});
