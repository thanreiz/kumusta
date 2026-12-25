import { expect, test } from "@playwright/test";
import { start } from "./helpers";

test("nothing is sent before the patient taps OK, and removed entries never are", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => r.url().includes("/api/starters") && sent.push(r.postData() ?? ""));
  await start(page);
  await page.getByRole("link", { name: "My notes" }).click();
  await page.getByRole("button", { name: /jump to the evening before/ }).click();
  await page.getByRole("region", { name: "Commute home" }).last().getByRole("button", { name: "Remove" }).click();
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: /talk about this/ }).click();
  expect(sent).toHaveLength(0);
  await page.getByRole("button", { name: "Approve and show my doctor" }).click();
  await expect(page.getByText("Sent to your doctor")).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).not.toContain("Packed MRT");
  expect(sent[0]).not.toMatch(/\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/i);
});

test("a rewritten draft is shown to the patient before it is sent", async ({ page }) => {
  await page.route("**/api/starters", (route) =>
    route.fulfill({ json: { mode: "ai", starters: [1, 2, 3].map((n) => ({ text: `Rewritten ${n}`, sourceIds: ["e07"] })) } }),
  );
  await start(page);
  await page.goto("/demo");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await page.getByRole("button", { name: "Approve and show my doctor" }).click();
  await expect(page.getByText("Rewritten 1")).toBeVisible();
  await expect(page.getByText("Sent to your doctor")).toHaveCount(0);
  await page.getByRole("button", { name: "Send this to my doctor" }).click();
  await expect(page.getByText("Sent to your doctor")).toBeVisible();
});
