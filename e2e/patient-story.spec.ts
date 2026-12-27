import { expect, test, type Page } from "@playwright/test";
import { expectFits, start, watchConsole } from "./helpers";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const sentHeading = (page: Page) => page.getByRole("heading", { name: "Sent to Dr. Lim." });

async function inView(page: Page) {
  await expect(sentHeading(page)).toBeInViewport({ ratio: 1 });
  await expect(sentHeading(page)).toBeFocused();
}

test("main buttons lead from the check-in to the doctor page", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await button(page, "Okay").click();
  await expectFits(page);
  await button(page, "Next: Ana’s notes").click();
  await expect(page.getByRole("heading", { name: "Your notes for the consult" })).toBeVisible();
  await button(page, "Approve and show my doctor").click();
  await inView(page);
  await expect(page.getByText("12 check-ins, with names and places replaced.")).toBeVisible();
  await expectFits(page);
  await button(page, "Back to my notes").click();
  await expect(page.getByRole("status").filter({ hasText: "Sent to Dr. Lim." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Sent to Dr. Lim." })).toBeVisible();
  await expect(sentHeading(page)).toHaveCount(0);
  await page.getByRole("banner").getByRole("link", { name: "Kumusta" }).click(); // the dev badge covers the first tab
  await expect(page.getByRole("button", { name: "Next: Ana’s notes" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("the sent page is in view on a computer, also after a rewritten draft", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route("**/api/starters", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    body.starters[0].text = "Rewritten starter.";
    await route.fulfill({ response, json: body });
  });
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Next: Ana’s notes").click();
  await button(page, "Approve and show my doctor").click();
  await expect(button(page, "Send this to my doctor")).toBeInViewport();
  const draft = page.getByRole("heading", { name: "Draft talking points" });
  await expect(draft).toBeFocused();
  await expect(page.getByText("Rewritten starter.")).toBeInViewport();
  await button(page, "Send this to my doctor").click();
  await inView(page);
  await button(page, "Next: Dr. Lim’s page").click();
  await expect(page).toHaveURL(/\/doctor$/);
});

test("check in anyway, as often as wanted, and a risky line still shows the hotline", async ({ page }) => {
  const errors = watchConsole(page);
  await start(page);
  await button(page, "Skip this check-in").click();
  await button(page, "Skip this check-in").click();
  for (const mood of ["Good", "Hard"]) {
    await button(page, "Check in anyway").click();
    await expect(page.getByRole("heading", { name: "How are you right now?" })).toBeFocused();
    await expect(button(page, "Don't bring this up again")).toHaveCount(0);
    await expectFits(page);
    await button(page, mood).click();
    await button(page, "Done").click();
  }
  await button(page, "Check in anyway").click();
  await button(page, "Close").click();
  await expect(page.getByRole("list", { name: "This week" }).getByRole("listitem").last()).toContainText("Hard");
  await page.getByRole("link", { name: "My notes" }).click();
  await expect(page.getByRole("region", { name: "Quick check-in" })).toHaveCount(2);
  await page.getByRole("banner").getByRole("link", { name: "Kumusta" }).click(); // the dev badge covers the first tab
  await button(page, "Check in anyway").click();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("gusto ko nang mamatay");
  await button(page, "Hard").click();
  await expect(page.getByRole("heading", { name: /You are not alone/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the reach-out reply goes away with the next action", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Hard").click();
  await button(page, "Yes, please").click();
  const reply = page.getByText("Your request is logged");
  await expect(reply).toBeVisible();
  await button(page, "Skip this check-in").click();
  await expect(reply).toHaveCount(0);
});

test("Edit changes the mood, and My notes says it was taken back", async ({ page }) => {
  await start(page);
  await page.getByRole("link", { name: "My notes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Not sent yet." })).toBeVisible();
  await button(page, /jump to the evening before/i).click();
  await button(page, "Approve and show my doctor").click();
  await button(page, "Back to my notes").click();
  const dinner = page.getByRole("region", { name: "Family dinner" });
  await dinner.getByRole("button", { name: "Edit" }).click();
  await dinner.getByRole("button", { name: "Hard" }).click();
  await expect(dinner.getByRole("button", { name: "Hard" })).toHaveAttribute("aria-pressed", "true");
  await expectFits(page);
  await dinner.getByRole("button", { name: "Save" }).click();
  await expect(dinner).toContainText("hard");
  await expect(page.getByRole("status").filter({ hasText: "Taken back." })).toBeVisible();
});

test("the short check opens from My notes at any time", async ({ page }) => {
  await start(page);
  await page.getByRole("link", { name: "My notes" }).click();
  await page.getByRole("link", { name: "Answer the short check" }).click();
  await expect(page.getByRole("heading", { name: "Two questions" })).toBeVisible();
});

test("the demo clock lists only events that would ask something", async ({ page }) => {
  await start(page);
  await page.getByText("Clock:").click();
  const select = page.getByLabel("Jump to the end of an event");
  await expect(select.locator("option", { hasText: "Client presentation" })).toHaveCount(0);
  await select.selectOption("2026-12-28T09:00:00+08:00");
  await expect(page.getByRole("heading", { name: "How was your commute to work?" })).toBeVisible();
});

test("an end-of-day pick is still asked after a reload", async ({ page }) => {
  await start(page);
  await button(page, "Skip this check-in").click();
  await page.getByText("Clock:").click();
  await button(page, /8 PM/).click();
  await page.getByRole("region", { name: "End of day" }).getByRole("button", { name: "Dinner" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "How was your dinner?" })).toBeVisible();
});

test("the consent text says which answers reach the staff log", async ({ page }) => {
  await page.goto("/");
  await button(page, "Start").click();
  await expect(page.getByText("Any answer that sounds risky shows the hotline.")).toBeVisible();
  await expect(page.getByText("Once a clinic is connected, on-duty clinic staff are alerted to the most serious ones, even if you don’t ask.")).toBeVisible();
});

test("My notes says so when it cannot be taken back yet", async ({ page, context }) => {
  await page.goto("/doctor");
  await page.getByRole("button", { name: "Invite patient" }).click();
  await page.goto((await page.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await page.getByRole("button", { name: /wants to connect with you/ }).click();
  await page.getByRole("link", { name: "Open Kumusta" }).click();
  await button(page, "Accept").click();
  await button(page, "Start").click();
  await button(page, "Okay, I understand").click();
  await button(page, "Skip").click();
  await expect(page.getByRole("heading", { name: /know first/ })).toBeVisible();
  await button(page, "Skip").click();
  await expect(page.getByText("Connected to Dr. Lim")).toBeVisible();
  await page.getByRole("link", { name: "My notes" }).click();
  await button(page, /jump to the evening before/i).click();
  await button(page, "Approve and show my doctor").click();
  await button(page, "Back to my notes").click();
  await expect(page.getByRole("status").filter({ hasText: "Sent to Dr. Lim." })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Not taken back yet." })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("status").filter({ hasText: "Taken back." })).toBeVisible({ timeout: 15_000 });
});

async function connect(page: Page) {
  await page.goto("/doctor");
  await page.getByRole("button", { name: "Invite patient" }).click();
  await page.goto((await page.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await page.getByRole("button", { name: /wants to connect with you/ }).click();
  await page.getByRole("link", { name: "Open Kumusta" }).click();
  await button(page, "Accept").click();
  await button(page, "Start").click();
  await button(page, "Okay, I understand").click();
  await button(page, "Skip").click();
  await expect(page.getByRole("heading", { name: /know first/ })).toBeVisible();
  await button(page, "Skip").click();
  await expect(page.getByText("Connected to Dr. Lim")).toBeVisible();
}

test("a check-in started by Ana reaches the connected doctor", async ({ page }) => {
  await connect(page);
  await button(page, "Skip this check-in").click();
  await button(page, "Skip this check-in").click();
  await button(page, "Check in anyway").click();
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("Quiet night at home.");
  await button(page, "Okay").click();
  await button(page, "Next: Ana’s notes").click();
  await button(page, "Approve and show my doctor").click();
  await inView(page);
  await button(page, "Next: Dr. Lim’s page").click();
  await expect(page.getByText("Quiet night at home.").first()).toBeVisible({ timeout: 10_000 });
});

test("a risky line leaves no smile, also after the reply is gone", async ({ page }) => {
  await start(page);
  await button(page, "Tell me more").click();
  await page.getByRole("textbox").fill("hindi ko na kaya");
  await button(page, "Okay").click();
  await button(page, "Not now").click();
  await button(page, "Skip this check-in").click();
  await expect(page.getByText("The hotline is here if you need it.")).toHaveCount(0);
  // A mood's face is the only ink stroke on it.
  const rest = page.getByRole("region", { name: "No question for now" });
  await expect(rest).toBeVisible();
  await expect(rest.locator("svg path.stroke-ink")).toHaveCount(0);
});

test("once the doctor finishes, My notes says the session ended and keeps every check-in", async ({ browser }) => {
  const doctor = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await doctor.goto("/doctor");
  await doctor.getByRole("button", { name: "Invite patient" }).click();
  await patient.goto((await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await patient.getByRole("button", { name: /wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await button(patient, "Accept").click();
  await button(patient, "Start").click();
  await button(patient, "Okay, I understand").click();
  await button(patient, "Skip").click();
  await expect(patient.getByRole("heading", { name: /know first/ })).toBeVisible();
  await button(patient, "Skip").click();
  await expect(patient.getByText("Connected to Dr. Lim")).toBeVisible();
  await patient.getByRole("link", { name: "My notes" }).click();
  await button(patient, /jump to the evening before/i).click();
  const all = await patient.getByRole("heading", { name: /^Check-ins/ }).innerText();
  await button(patient, "Approve and show my doctor").click();
  await button(patient, "Back to my notes").click();

  await button(doctor, "Finish consult").click();
  await button(doctor, "Yes, delete").click();
  await expect(doctor.getByRole("heading", { name: "Consult finished." })).toBeVisible();

  // Nothing is touched on Ana's side: the page finds out by itself.
  const line = "Your session with Dr. Lim has ended. Your check-ins are still on this device.";
  await expect(patient.getByRole("status").filter({ hasText: line })).toBeVisible({ timeout: 20_000 });
  await expect(patient.getByRole("banner")).toContainText("Session with Dr. Lim ended.");
  await expect(patient.getByText(/Taken back|That invite didn't work/)).toHaveCount(0);
  await expect(patient.getByRole("heading", { name: all })).toBeVisible();
  await expectFits(patient);
  await patient.screenshot({ path: "test-results/session-ended-360.png" });
});

test("on one device too, a finished consult is not called taken back", async ({ page }) => {
  await start(page);
  await button(page, "Okay").click();
  await button(page, "Next: Ana’s notes").click();
  await button(page, "Approve and show my doctor").click();
  await button(page, "Next: Dr. Lim’s page").click();
  await button(page, "Finish consult").click();
  await button(page, "Yes, delete").click();
  await expect(page.getByRole("heading", { name: "Consult finished." })).toBeVisible();
  await page.goto("/notes");
  await expect(page.getByRole("status").filter({ hasText: "Your session with Dr. Lim has ended." })).toBeVisible();
  await expect(page.getByText("Taken back.")).toHaveCount(0);
});

test("on a slow link nothing is called sent or taken back before the server says so", async ({ page }) => {
  await connect(page);
  await page.getByRole("link", { name: "My notes" }).click();
  await button(page, /jump to the evening before/i).click();
  let release = () => {};
  let held = new Promise<void>((done) => (release = done));
  await page.route("**/api/session", async (route) => {
    if (route.request().method() === "PUT") await held;
    await route.continue();
  });
  await button(page, "Approve and show my doctor").click();
  await expect(page.getByRole("heading", { name: "Sending…" })).toBeVisible();
  await expect(sentHeading(page)).toHaveCount(0);
  release();
  await inView(page);
  held = new Promise<void>((done) => (release = done));
  await button(page, "Back to my notes").click();
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Not taken back yet." })).toBeVisible();
  await expect(page.getByText("Taken back.")).toHaveCount(0);
  release();
  await expect(page.getByRole("status").filter({ hasText: "Taken back." })).toBeVisible();
});
