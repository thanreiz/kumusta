import { expect, test, type Browser, type Page } from "@playwright/test";
import { begin, expectFits, watchConsole } from "./helpers";

const names = /\b(Bea|Paolo|Migs|Liza|Pasig|Kapitolyo|EDSA|BGC)\b/i;

/** Doctor and patient in separate browsers, connected through the emailed invite. */
async function connect(browser: Browser) {
  const doctor = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  const errors = [watchConsole(doctor), watchConsole(patient)];
  const sent: string[] = [];
  patient.on("request", (r) => r.url().includes("/api/") && r.method() !== "GET" && sent.push(r.postData() ?? ""));
  await doctor.goto("/doctor");
  await expect(doctor.getByText("No patient yet.")).toBeVisible();
  await doctor.getByRole("button", { name: "Invite patient" }).click();
  await expect(doctor.getByText("Invited", { exact: true })).toBeVisible();
  const href = await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href");
  await patient.goto(href!);
  await expect(patient.getByText("This inbox is inside Kumusta. Nothing was emailed.")).toBeVisible();
  await patient.getByRole("button", { name: /Dr\. Lim wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await expect(patient.getByText("Dr. Lim invited you to Kumusta")).toBeVisible();
  await expectFits(patient);
  return { doctor, patient, errors, sent };
}

async function accept(patient: Page) {
  await patient.getByRole("button", { name: "Accept", exact: true }).click();
  await begin(patient);
  await expect(patient.getByText("Connected to Dr. Lim")).toBeVisible();
}

test("doctor invites, patient accepts and approves, doctor sees it, an edit closes it", async ({ browser }) => {
  const { doctor, patient, errors, sent } = await connect(browser);
  await patient.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(patient.getByRole("button", { name: "Start", exact: true })).toBeVisible();
  expect(sent.filter((b) => !b.includes("invite"))).toEqual([]);
  await expect(doctor.getByText("Invited", { exact: true })).toBeVisible();
  await begin(patient);
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible({ timeout: 5000 });

  await patient.getByRole("link", { name: "My notes" }).click();
  await patient.getByRole("button", { name: /jump to the evening before/i }).click();
  await patient.getByRole("region", { name: "Commute home" }).last().getByRole("button", { name: "Remove" }).click();
  await patient.getByRole("button", { name: "Approve and show my doctor" }).click();
  await patient.getByRole("button", { name: "Back to my notes" }).click();
  await expect(doctor.getByText("Notes ready")).toBeVisible({ timeout: 5000 });
  await expect(doctor.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await expect(doctor.getByText("1 withheld").filter({ visible: true })).toBeVisible();
  await expect(doctor.locator("main")).not.toContainText(names);

  await patient.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  await expect(doctor.getByText("Ana changed the notes. Waiting for a new OK.")).toBeVisible({ timeout: 5000 });
  await expect(doctor.getByText("Waiting for a new OK", { exact: true })).toBeVisible();
  await expect(doctor.getByRole("region", { name: "Conversation starters" })).toHaveCount(0);

  expect(sent.join("\n")).not.toContain("Packed MRT");
  expect(sent.join("\n")).not.toMatch(names);
  await expectFits(doctor);
  await expectFits(patient);
  expect(errors.flat()).toEqual([]);
});

test("declining sends nothing, and a used invite does not work again", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  const invite = patient.url();
  await patient.getByRole("button", { name: "Not now" }).click();
  await expect(patient.getByText("Okay. Nothing was shared.")).toBeVisible();
  await expect(doctor.getByText("Invited", { exact: true })).toBeVisible();
  await patient.goto("/inbox");
  await patient.goto(invite);
  await accept(patient);
  const other = await (await browser.newContext()).newPage();
  await other.goto(invite);
  await expect(other.getByText("That invite didn't work.")).toBeVisible();
});

test("a serious answer reaches the staff log on the doctor's device without its words", async ({ browser }) => {
  const { doctor, patient, sent } = await connect(browser);
  await accept(patient);
  await patient.getByRole("button", { name: "Tell me more" }).click();
  await patient.getByRole("textbox").fill("gusto ko nang magpakamatay");
  await patient.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(patient.getByRole("link", { name: /1553 free/ })).toBeVisible({ timeout: 1000 });
  await doctor.goto("/staff");
  await expect(doctor.getByText("check-in after “Dinner”")).toBeVisible({ timeout: 5000 });
  expect(sent.join("\n")).not.toContain("magpakamatay");
});

test("leaving closes the doctor's view", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await accept(patient);
  await patient.getByRole("button", { name: /Connected to Dr\. Lim/ }).click();
  await patient.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await expect(patient.getByText("Connected to Dr. Lim")).toHaveCount(0);
  await expect(doctor.getByText("This session has ended.")).toBeVisible({ timeout: 5000 });
});

test("one browser: starting over after an ended session still reaches the doctor page", async ({ page }) => {
  await page.goto("/doctor");
  await page.getByRole("button", { name: "Invite patient" }).click();
  await page.getByRole("link", { name: "Open Ana’s inbox" }).click();
  await page.getByRole("button", { name: /wants to connect with you/ }).click();
  await page.getByRole("link", { name: "Open Kumusta" }).click();
  await accept(page);
  await page.goto("/tour");
  await page.getByRole("button", { name: "Start as Ana" }).click();
  await begin(page);
  await page.goto("/tour");
  await page.getByRole("button", { name: "Jump to the evening before" }).click();
  await page.getByRole("button", { name: "Approve and show my doctor" }).click();
  await expect(page.getByText(/Sent to (your doctor|Dr\. Lim)/).first()).toBeVisible();
  await page.goto("/tour");
  await page.getByRole("button", { name: "Open the doctor page" }).click();
  await expect(page.getByRole("region", { name: "Conversation starters" })).toBeVisible();
  await expect(page.getByText("This session has ended.")).toHaveCount(0); // starting over clears it
});

test("own words reach the doctor only after approval, with names replaced", async ({ browser }) => {
  const { doctor, patient, sent } = await connect(browser);
  await patient.getByRole("button", { name: "Accept", exact: true }).click();
  await patient.getByRole("button", { name: "Start", exact: true }).click();
  await patient.getByRole("button", { name: "Okay, I understand" }).click();
  await patient.getByRole("button", { name: "Nothing, that's okay" }).click();
  await patient.getByRole("textbox").fill("Holidays with Paolo are hard for me.");
  await patient.getByRole("button", { name: "Save", exact: true }).click();
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible({ timeout: 5000 });
  expect(sent.join("\n")).not.toContain("Holidays with");
  await patient.getByRole("link", { name: "My notes" }).click();
  await expect(patient.getByRole("region", { name: "In your own words" })).toContainText("Holidays with Paolo");
  await patient.getByRole("button", { name: /jump to the evening before/i }).click();
  await patient.getByRole("button", { name: "Approve and show my doctor" }).click();
  await expect(doctor.getByRole("region", { name: "In the patient's own words" })).toContainText("Holidays with a friend are hard for me.", { timeout: 5000 });
  expect(sent.join("\n")).not.toContain("Paolo");
});

test("offline: the hotline still shows at once, and the copy is sent later", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await accept(patient);
  await patient.context().setOffline(true);
  await patient.getByRole("button", { name: "Tell me more" }).click();
  await patient.getByRole("textbox").fill("I want to kill myself");
  await patient.getByRole("button", { name: "Okay", exact: true }).click();
  await expect(patient.getByRole("link", { name: /1553 free/ })).toBeVisible({ timeout: 1000 });
  await patient.context().setOffline(false);
  await doctor.goto("/staff");
  await expect(doctor.getByText("check-in after “Dinner”")).toBeVisible({ timeout: 10_000 });
});

test("approving while switching to another doctor sends that doctor nothing", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await accept(patient);
  await patient.getByRole("link", { name: "My notes" }).click();
  await patient.getByRole("button", { name: /jump to the evening before/i }).click();
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await patient.route("**/api/starters", async (route) => {
    await held;
    await route.continue();
  });
  await patient.getByRole("button", { name: "Approve and show my doctor" }).click();
  await expect(patient.getByRole("button", { name: "Preparing…" })).toBeVisible();

  const next = await (await browser.newContext()).newPage();
  await next.goto("/doctor");
  await next.getByRole("button", { name: "Invite patient" }).click();
  const tab = await patient.context().newPage();
  await tab.goto((await next.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await tab.getByRole("button", { name: /Dr\. Lim wants to connect with you/ }).click();
  await tab.getByRole("link", { name: "Open Kumusta" }).click();
  await tab.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(next.getByText("Connected, no notes yet")).toBeVisible({ timeout: 5000 });

  release();
  await expect(patient.getByRole("button", { name: "Approve and show my doctor" })).toBeEnabled();
  await expect(patient.getByText("Dr. Lim has not seen anything.")).toBeVisible();
  await expect(doctor.getByRole("region", { name: "Conversation starters" })).toHaveCount(0);
  await patient.waitForTimeout(4000); // longer than one poll of the doctor page
  await expect(next.getByText("Connected, no notes yet")).toBeVisible();
});
