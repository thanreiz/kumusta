import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("doctor sees nothing until approval, then one page", async ({ page, browserName }, info) => {
  const errors = watchConsole(page);
  await start(page);
  await page.goto("/doctor");
  await expect(page.getByRole("heading", { name: "Waiting for the patient" })).toBeVisible();

  await page.getByRole("link", { name: /Back to the patient/ }).click();
  await page.getByRole("button", { name: /tumalon sa gabi/ }).click();
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: /Pag-usapan/ }).click();
  await page.getByRole("region", { name: "Commute pauwi" }).last().getByRole("button", { name: "Tanggalin" }).click();
  await page.getByRole("button", { name: "Okay na, ipakita kay Doc" }).click();
  await page.getByRole("link", { name: /page ni Doc/ }).click();

  const starters = page.getByRole("region", { name: "Conversation starters" });
  await expect(starters.getByRole("listitem").filter({ hasText: "Why this?" })).toHaveCount(3);
  await starters.getByText("Why this?").first().click();
  await expect(starters.locator("details[open] li").first()).toBeVisible();
  await expect(page.getByText("1 withheld by the patient")).toBeVisible();
  await expect(page.getByRole("region", { name: "What the patient wants to talk about" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Tap and words" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/);
  await expectFits(page);
  await page.screenshot({ path: `test-results/shots/doctor-${info.project.name}.png`, fullPage: true });

  if (browserName === "chromium") {
    const pdf = await page.pdf({ format: "A4", margin: { top: "1cm", bottom: "1cm", left: "1cm", right: "1cm" } });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
  }
  expect(errors).toEqual([]);
});
