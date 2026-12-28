import { expect, test, type Page } from "@playwright/test";
import { begin, expectFits, settled, start, watchConsole } from "./helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("risky answer shows the hotline within a second and logs only on yes", async ({ page }) => {
  const errors = watchConsole(page);
  const requests: string[] = [];
  await start(page);
  page.on("request", (r) => requests.push(r.url()));
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await page.getByRole("button", { name: "Hard", exact: true }).click();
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
  await page.getByRole("button", { name: "Hard", exact: true }).click();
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

test("words left in a text field are checked, whichever way it is left", async ({ page }) => {
  const words = "hindi ko na kaya";
  const safety = page.getByRole("heading", { name: /You are not alone/ });
  const nav = page.getByRole("navigation", { name: "Main" });
  const heard = async () => {
    await expect(safety).toBeVisible({ timeout: 2000 });
    await button(page, "Not now").click();
    await expect(safety).toHaveCount(0);
  };
  await start(page);
  // Another event of today.
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill(words);
  await page.getByRole("button", { name: /^Sunday mass/ }).click();
  await heard();
  // Another tab.
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill(words);
  await nav.getByRole("link", { name: "My notes" }).click();
  await heard();
  // Back.
  await button(page, "Add something").click();
  await page.getByRole("textbox").fill(words);
  await button(page, "Back").click();
  await heard();
  // Ordinary words are left in peace.
  await button(page, "Add something").click();
  await page.getByRole("textbox").fill("A quiet week.");
  await button(page, "Back").click();
  await page.waitForTimeout(300);
  await expect(safety).toHaveCount(0);
});

test("a skipped setup question is checked too", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Start", "Okay, I understand", "Skip"]) await button(page, name).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Skip").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible({ timeout: 1000 });
});

test("a double tap on Save does not answer the safety screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "My notes" }).click();
  await page.getByRole("region", { name: "Anything else you want Dr. Lim to know?" }).getByRole("button").first().click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  const save = button(page, "Save");
  await save.scrollIntoViewIfNeeded();
  await settled(page);
  const box = (await save.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(200);
  await page.mouse.click(x, y);
  const safety = page.getByRole("heading", { name: /You are not alone/ });
  await expect(safety).toBeVisible();
  // A moment later the same button answers.
  await page.waitForTimeout(400);
  await button(page, "Not now").click();
  await expect(safety).toHaveCount(0);
});

test("the hotline bar stays after a reload and a visit to the doctor's page, until Ana starts over", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Hard").click();
  await button(page, "Not now").click();
  const bar = page.getByRole("complementary", { name: "Crisis hotline" });
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "My notes" }).click();
  await expect(bar).toBeVisible();
  await page.reload();
  await expect(bar).toBeVisible();
  await page.goto("/doctor");
  await page.goto("/learned");
  await expect(bar).toBeVisible();
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await begin(page);
  await nav.getByRole("link", { name: "My notes" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(bar).toHaveCount(0);
});

test("words typed and then reloaded away are checked, once", async ({ page }) => {
  const safety = page.getByRole("heading", { name: /You are not alone/ });
  await start(page);
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill("magpapakamatay na ako");
  await page.reload();
  await expect(safety).toBeVisible();
  await button(page, "Not now").click();
  await page.goto("/staff");
  await expect(page.getByText("check-in after “Dinner”")).toHaveCount(1);
});

test("words typed at the setup question are checked after a reload or the browser's Back", async ({ page }) => {
  const safety = page.getByRole("heading", { name: /You are not alone/ });
  const toQuestion = async () => {
    for (const name of ["Start", "Okay, I understand", "Skip"]) await button(page, name).click();
    await page.getByRole("textbox").fill("hindi ko na kaya");
  };
  await page.goto("/");
  await toQuestion();
  await page.reload();
  await expect(safety).toBeVisible();
  await page.goto("/tour");
  await button(page, "Start as Ana").click();
  await toQuestion();
  await page.goBack();
  await page.goForward();
  await expect(safety).toBeVisible();
});
