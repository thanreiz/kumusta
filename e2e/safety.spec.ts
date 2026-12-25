import { expect, test } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

test("risky answer shows the hotline within a second and logs only on yes", async ({ page }) => {
  const errors = watchConsole(page);
  const requests: string[] = [];
  await start(page);
  page.on("request", (r) => requests.push(r.url()));
  await page.getByRole("button", { name: "Dagdagan ng isang linya" }).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await page.getByRole("button", { name: "Hard" }).click();
  await expect(page.getByRole("link", { name: /1553 libre/ })).toBeVisible({ timeout: 1000 });
  expect(requests.filter((u) => u.includes("/api/"))).toEqual([]);
  await expectFits(page);
  await page.getByRole("button", { name: "Oo, sige" }).click();
  await page.goto("/staff");
  await expect(page.getByText("No alerts.")).toBeVisible();
  await expect(page.getByText("check-in after “Dinner”")).toBeVisible();
  expect(errors).toEqual([]);
});

test("most serious answer alerts the clinic even on no, and survives reload", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Dagdagan ng isang linya" }).click();
  await page.getByRole("textbox").fill("gusto ko nang magpakamatay");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByText("naka-alerto na")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Hindi muna" }).click();
  await page.goto("/staff");
  await expect(page.getByText("No requests.")).toBeVisible();
  await expect(page.getByText("check-in after “Dinner”")).toBeVisible();
});
