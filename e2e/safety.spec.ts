import { expect, test } from "@playwright/test";
import { begin, expectFits, start, watchConsole } from "./helpers";

test("risky answer shows the hotline within a second and logs only on yes", async ({ page }) => {
  const errors = watchConsole(page);
  const requests: string[] = [];
  await start(page);
  page.on("request", (r) => requests.push(r.url()));
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await page.getByRole("button", { name: "Hard" }).click();
  await expect(page.getByRole("link", { name: /1553 free/ })).toBeVisible({ timeout: 1000 });
  expect(requests.filter((u) => u.includes("/api/"))).toEqual([]);
  await expectFits(page);
  await page.getByRole("button", { name: "Yes, please" }).click();
  await page.goto("/staff");
  await expect(page.getByText("No alerts logged. Kumusta can miss things.")).toBeVisible();
  await expect(page.getByText("check-in after “Dinner”")).toBeVisible();
  expect(errors).toEqual([]);
});

test("most serious answer alerts the clinic even on no, and survives reload", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("gusto ko nang magpakamatay");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByText("also goes to the clinic staff log")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Not now" }).click();
  await page.goto("/staff");
  await expect(page.getByText("No requests logged.")).toBeVisible();
  await expect(page.getByText("check-in after “Dinner”")).toBeVisible();
});

test("a serious answer in setup opens the safety screen at once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Okay, I understand" }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByRole("textbox").fill("I want to kill myself");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("link", { name: /1553 free/ })).toBeVisible({ timeout: 1000 });
  await page.goto("/staff");
  await expect(page.getByText("their own words at the start")).toBeVisible();
});

test("English phrases typed on a phone keyboard reach the safety screen", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("I don’t want to live anymore");
  await page.getByRole("button", { name: "Hard" }).click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible({ timeout: 1000 });
  await expect(page.getByText("also goes to the clinic staff log")).toHaveCount(0);
  await page.getByRole("button", { name: "Not now" }).click();
  await page.goto("/tour");
  await page.getByRole("button", { name: "Start as Ana" }).click();
  await begin(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("I want to kill myself");
  await page.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(page.getByText("also goes to the clinic staff log")).toBeVisible();
});
