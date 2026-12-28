import { expect, test, type Browser, type Page } from "@playwright/test";
import { begin, expectFits, start, watchConsole } from "./helpers";

// specs/demo-safe.md, My notes.

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const notSent = "Not sent. No doctor is connected.";

async function toReview(page: Page) {
  await page.goto("/notes");
  await button(page, "Jump to the evening before").click();
}

/** Doctor and patient in separate browsers, connected. */
async function connect(browser: Browser) {
  const doctor = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await doctor.goto("/doctor");
  await button(doctor, "Invite patient").click();
  const inbox = (await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!;
  await patient.goto(inbox);
  await patient.getByRole("button", { name: /wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await button(patient, "Accept").click();
  await begin(patient);
  await expect(patient.getByText("Connected to Dr. Lim")).toBeVisible();
  return { doctor, patient };
}

test("after leaving, nothing says sent, also after approving again", async ({ browser }) => {
  const { patient } = await connect(browser);
  const errors = watchConsole(patient);
  await toReview(patient);
  await button(patient, /^Approve and send/).click();
  await expect(patient.getByRole("heading", { name: "Sent to Dr. Lim." })).toBeVisible();
  await button(patient, "Back to my notes").click();
  await button(patient, /Connected to Dr\. Lim/).click();
  await patient.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await expect(patient.getByRole("status").filter({ hasText: notSent })).toBeVisible();
  await expect(patient.getByText("Sent to Dr. Lim.")).toHaveCount(0);
  await expectFits(patient);

  // An edit takes the approval back, so it can be sent again.
  await button(patient, "Add something").click();
  await patient.getByRole("textbox").fill("Work has been heavy");
  await button(patient, "Save").click();
  await button(patient, /^Approve and send/).click();
  await expect(patient.getByRole("heading", { name: notSent })).toBeVisible();
  await expect(patient.getByText("Sent to Dr. Lim.")).toHaveCount(0);
  await expectFits(patient);
  expect(errors).toEqual([]);
});

test("the second tap on Approve and send does not leave the Sent screen", async ({ page }) => {
  // With less motion the Sent screen does not rise into place, so its buttons are there at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await toReview(page);
  await button(page, /^Approve and send/).click();
  const back = button(page, "Back to my notes");
  await expect(back).toBeVisible();
  // A tap 200 ms after the first, on the place where the button has just appeared.
  await page.waitForTimeout(200);
  const box = (await back.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(700);
  await expect(page.getByRole("heading", { name: "Sent to Dr. Lim." })).toBeVisible();
  // Half a second on, the button works.
  await back.click();
  await expect(page.getByRole("heading", { name: "Sent to Dr. Lim." })).toHaveCount(0);
});

test("own words show what Dr. Lim gets, only when names were replaced", async ({ page }) => {
  await start(page);
  await toReview(page);
  const about = page.getByRole("region", { name: "Anything else you want Dr. Lim to know?" });
  const exact = about.getByText("Exact words Dr. Lim gets");
  await button(page, "Add something").click();
  await about.getByRole("textbox").fill("Work has been heavy");
  await button(page, "Save").click();
  await expect(exact).toHaveCount(0);
  await button(page, "Edit").click();
  await about.getByRole("textbox").fill("I had a fight with Paolo in Pasig");
  await button(page, "Save").click();
  await exact.click();
  await expect(about.getByRole("listitem")).not.toContainText(/Paolo|Pasig/);
  await expect(about.getByRole("listitem")).toContainText("I had a fight with");
  await expectFits(page);
});

test("approving while the join has not got through does not say sent", async ({ browser }) => {
  test.setTimeout(90_000); // it waits through a retry
  const doctor = await (await browser.newContext()).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await doctor.goto("/doctor");
  await button(doctor, "Invite patient").click();
  const inbox = (await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!;
  await patient.route("**/api/join", (route) => route.abort());
  await patient.goto(`/join#${inbox.split("#")[1]}`);
  await button(patient, "Accept").click();
  await begin(patient);
  await toReview(patient);
  await button(patient, /^Approve and send/).click();
  await expect(patient.getByRole("heading", { name: "Not sent yet." })).toBeVisible();
  await expect(patient.getByText("Sent to Dr. Lim.")).toHaveCount(0);
  await patient.unroute("**/api/join");
  await expect(patient.getByRole("heading", { name: "Sent to Dr. Lim." })).toBeVisible({ timeout: 40_000 });
});
