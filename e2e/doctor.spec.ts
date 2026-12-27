import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("doctor sees nothing until approval, then one page", async ({ page, browserName }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.goto("/doctor");
  await expect(page.getByRole("heading", { name: "Waiting for the patient" })).toBeVisible();

  await page.getByRole("link", { name: /Back to the patient/ }).click();
  await page.getByRole("button", { name: /jump to the evening before/i }).click();
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: /talk about this/ }).click();
  await page.getByRole("region", { name: "Commute home" }).last().getByRole("button", { name: "Remove" }).click();
  await page.getByRole("button", { name: "Approve and show my doctor" }).click();
  await page.getByRole("button", { name: "Next: Dr. Lim’s page" }).click();

  const starters = page.getByRole("region", { name: "Conversation starters" });
  await expect(starters.getByRole("listitem").filter({ hasText: "Why this?" })).toHaveCount(3);
  await starters.getByText("Why this?").first().click();
  await expect(starters.locator("details[open] li").first()).toBeVisible();
  await expect(page.getByText("1 withheld").filter({ visible: true })).toBeVisible();
  const list = page.getByRole("list", { name: "All shared check-ins" }).getByRole("listitem");
  await expect(list.filter({ hasText: "The patient wants to talk about this" })).toHaveCount(1);
  await expect(list.filter({ hasText: "Tap and words differ" }).first()).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/);
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/doctor-${info.project.name}.png`, fullPage: true });

  if (browserName === "chromium") {
    const pdf = await page.pdf({ format: "A4", margin: { top: "1cm", bottom: "1cm", left: "1cm", right: "1cm" } });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
  }
  expect(errors).toEqual([]);
});
