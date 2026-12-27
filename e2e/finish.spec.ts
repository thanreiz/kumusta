import { expect, test, type Browser, type Page } from "@playwright/test";
import { begin, expectFits, start, watchConsole } from "./helpers";

// specs/end-to-end.md, the doctor side: screens 4 to 6 and the fixes.

const sent = (page: Page) => page.getByText(/Sent to (your doctor|Dr\. Lim)/).first();
const starters = (page: Page) => page.getByRole("region", { name: "Conversation starters" });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true });

/** From My notes: approve, and come back to the notes. */
async function approve(page: Page) {
  const jump = page.getByRole("button", { name: /jump to the evening before/i });
  await expect(jump.or(button(page, "Approve and show my doctor")).first()).toBeVisible();
  if (await jump.count()) await jump.click();
  await button(page, "Approve and show my doctor").first().click();
  await expect(sent(page)).toBeVisible();
  const back = button(page, "Back to my notes");
  if (await back.count()) await back.click();
}

async function oneDevice(page: Page) {
  await start(page);
  await page.goto("/notes");
  await approve(page);
  await page.goto("/doctor");
  await expect(starters(page)).toBeVisible();
}

/** Doctor and patient in separate browsers, connected. */
async function connect(browser: Browser) {
  const doctorContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const patientContext = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const doctor = await doctorContext.newPage();
  const patient = await patientContext.newPage();
  const errors = [watchConsole(doctor), watchConsole(patient)];
  await doctor.goto("/doctor");
  await button(doctor, "Invite patient").click();
  const inbox = (await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!;
  await patient.goto(inbox);
  await patient.getByRole("button", { name: /wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  const join = patient.url();
  await button(patient, "Accept").click();
  await begin(patient);
  await expect(patient.getByText("Connected to Dr. Lim")).toBeVisible();
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible({ timeout: 5000 });
  return { doctor, patient, inbox, join, errors };
}

test("the whole question stays above the hotline when connected, and after a skip", async ({ browser }) => {
  const { patient } = await connect(browser);
  const fits = async (state: string) => {
    const mute = patient.getByRole("button", { name: "Don't bring this up again" });
    await expect(mute).toBeVisible();
    const card = (await patient.getByRole("region", { name: "Check-in" }).boundingBox())!;
    const hotline = (await patient.getByRole("complementary", { name: "Crisis hotline" }).boundingBox())!;
    expect(card.y + card.height, state).toBeLessThanOrEqual(hotline.y);
    const add = (await button(patient, "Add a line").boundingBox())!;
    expect(Math.abs(add.y - (await mute.boundingBox())!.y), "one row").toBeLessThan(2);
  };
  // Some phones draw text a little wider.
  await patient.addStyleTag({ content: "main button { letter-spacing: 0.3px }" });
  await fits("connected");
  await button(patient, "Skip this check-in").click();
  await expect(patient.getByRole("heading", { name: "How was your Sunday mass?" })).toBeVisible();
  await fits("connected, after a skip");
});

const stored = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);

test("phone: one row, and the first starter is on the first screen", async ({ page }) => {
  await oneDevice(page);
  // The care look puts the patient and what came up above the starters.
  await expect(starters(page).getByRole("listitem").first()).toBeInViewport();
  const logo = (await page.getByRole("link", { name: "Kumusta, how it works" }).boundingBox())!;
  const staff = (await page.getByRole("link", { name: /Staff log/ }).boundingBox())!;
  expect(Math.abs(logo.y - staff.y)).toBeLessThan(10);
  for (const box of [logo, staff]) expect(box.height).toBeGreaterThanOrEqual(44);
  await expectFits(page);
  await page.getByRole("link", { name: "Kumusta, how it works" }).click();
  await expect(page).toHaveURL(/\/tour$/);
});

test("200% text: no sideways scroll", async ({ page }) => {
  await oneDevice(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await expectFits(page);
});

test("talked about stays after a reload and finishing deletes the notes", async ({ page }) => {
  const errors = watchConsole(page);
  await oneDevice(page);
  const talked = starters(page).getByRole("button", { name: "Talked about" });
  await expect(talked).toHaveCount(3);
  await talked.first().click();
  await page.reload();
  await expect(talked.first()).toHaveAttribute("aria-pressed", "true");
  await expect(talked.nth(1)).toHaveAttribute("aria-pressed", "false");

  await button(page, "Finish consult").click();
  await button(page, "Not yet").click();
  await expect(starters(page)).toBeVisible();
  await button(page, "Finish consult").click();
  await button(page, "Yes, delete").click();
  await expect(page.getByRole("heading", { name: "Consult finished." })).toBeVisible();
  await expect(page.getByText("Ana keeps every check-in.")).toBeVisible();
  await expect(starters(page)).toHaveCount(0);
  await expectFits(page);
  expect(await stored(page, "kumusta:talked:v1")).toBeNull();
  const state = await stored(page, "kumusta:v3");
  expect(state.approval).toBeNull();
  expect(state.entries.length).toBeGreaterThan(5);
  await page.getByRole("link", { name: "Back to the start" }).click();
  await expect(page).toHaveURL(/\/tour$/);
  expect(errors).toEqual([]);
});

test("finishing ends both tokens, and a new invite starts again", async ({ browser, request }) => {
  const { doctor, patient } = await connect(browser);
  await patient.goto("/notes");
  await approve(patient);
  await expect(starters(doctor)).toBeVisible({ timeout: 5000 });
  const { doctorToken } = await stored(doctor, "kumusta:doctor:v1");
  const { token } = await stored(patient, "kumusta:link:v1");

  await button(doctor, "Finish consult").click();
  await button(doctor, "Yes, delete").click();
  await expect(doctor.getByRole("heading", { name: "Consult finished." })).toBeVisible();

  const care = await request.get("/api/care", { headers: { authorization: `Bearer ${doctorToken}` } });
  expect(await care.json()).toEqual({ status: "ended" });
  const save = await request.put("/api/session", {
    headers: { authorization: `Bearer ${token}` },
    data: { rev: 99, approval: null, alerts: [], requests: [] },
  });
  expect(await save.json()).toEqual({ status: "ended" });
  expect((await stored(patient, "kumusta:v3")).entries.length).toBeGreaterThan(5);

  await button(doctor, "Invite Ana again").click();
  await expect(doctor.getByRole("img", { name: /QR code/ })).toBeInViewport({ ratio: 1 });
});

test("a finish the server never got deletes nothing", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await patient.goto("/notes");
  await approve(patient);
  await expect(starters(doctor)).toBeVisible({ timeout: 5000 });
  await doctor.route("**/api/invite", (route) => route.abort());
  await button(doctor, "Finish consult").click();
  await button(doctor, "Yes, delete").click();
  await expect(doctor.getByText("nothing was deleted")).toBeVisible();
  await expect(starters(doctor)).toBeVisible();
  await expect(doctor.getByRole("heading", { name: "Consult finished." })).toHaveCount(0);
});

test("invite patient brings the QR code into view, and approved notes are not under it", async ({ page }) => {
  await oneDevice(page);
  const invite = button(page, "Invite patient");
  await invite.scrollIntoViewIfNeeded();
  await invite.click();
  await expect(page.getByRole("img", { name: /QR code/ })).toBeInViewport({ ratio: 1 });
  await expect(starters(page)).toHaveCount(0);
});

test("changed notes, ending with none, and the used invite on the connected device", async ({ browser }) => {
  const { doctor, patient, inbox, join } = await connect(browser);
  await patient.goto(join);
  await expect(patient.getByText("You're connected to Dr. Lim.")).toBeVisible();
  await patient.goto(inbox);
  await patient.goto("/notes");
  await approve(patient);
  await expect(starters(doctor)).toBeVisible({ timeout: 5000 });
  await patient.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  const changed = doctor.getByRole("heading", { name: "Ana changed the notes. Waiting for a new OK." });
  await expect(changed).toBeVisible({ timeout: 5000 });
  await doctor.reload();
  await expect(changed).toBeVisible({ timeout: 5000 });
  await button(doctor, "End session").click();
  await button(doctor, "Yes, delete").click();
  await expect(button(doctor, "Invite patient")).toBeVisible();

  // Ana finds out with the next change that is sent, and nothing stays marked as sent.
  await button(patient, "Approve and show my doctor").first().click();
  await expect(patient.getByText("Connected to Dr. Lim")).toHaveCount(0);
  await expect.poll(async () => (await stored(patient, "kumusta:v3")).approval).toBeNull();
  await expect(patient.getByText("didn't work")).toHaveCount(0);
});

test("the staff log link says how many entries there are", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await expect(doctor.getByRole("link", { name: "Staff log", exact: true })).toBeVisible();
  await button(patient, "Add a line").click();
  await patient.getByRole("textbox").fill("I want to kill myself");
  await button(patient, "Okay").click();
  await expect(doctor.getByRole("link", { name: "Staff log (1)" })).toBeVisible({ timeout: 5000 });
});

test("a hanging face adds no Back step", async ({ page }) => {
  await oneDevice(page);
  const before = await page.evaluate(() => history.length);
  const faces = page.getByRole("list", { name: "Latest check-ins, jump to one" }).getByRole("link");
  await faces.first().click();
  await faces.last().click();
  await expect(page).toHaveURL(/#shared-/);
  expect(await page.evaluate(() => history.length)).toBe(before);
  await expect(page.locator("li:target")).toHaveCount(1);
});

test("one device: a change reads as changed, and finishing does not", async ({ page }) => {
  await oneDevice(page);
  await page.goto("/notes");
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  await page.goto("/doctor");
  const changed = page.getByRole("heading", { name: "Ana changed the notes. Waiting for a new OK." });
  await expect(changed).toBeVisible();
  await page.goto("/notes");
  await approve(page);
  await page.goto("/doctor");
  await button(page, "Finish consult").click();
  await button(page, "Yes, delete").click();
  await expect(page.getByRole("heading", { name: "Consult finished." })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Waiting for the patient" })).toBeVisible();
});

test("one device without a reload: after a new approval the finished screen is gone for good", async ({ page }) => {
  await start(page);
  await page.goto("/notes");
  // From here on, only what is on screen: a full load would forget the finish anyway.
  await approve(page);
  await page.getByRole("link", { name: /open the doctor page/i }).click();
  await button(page, "Finish consult").click();
  await button(page, "Yes, delete").click();
  await page.getByRole("link", { name: "Back to the start" }).click();
  await button(page, "Jump to the evening before").click();
  await button(page, "Approve and show my doctor").first().click();
  await button(page, "Next: Dr. Lim’s page").click();
  await expect(starters(page)).toBeVisible();
  await page.getByRole("link", { name: /Back to the patient view/ }).click();
  await page.getByRole("region", { name: "Family dinner" }).getByRole("button", { name: "Remove" }).click();
  await page.getByRole("link", { name: /open the doctor page/i }).click();
  await expect(page.getByRole("heading", { name: "Ana changed the notes. Waiting for a new OK." })).toBeVisible();
});

test("the delete question starts on Not yet, and says what else goes", async ({ browser }) => {
  const { doctor, patient } = await connect(browser);
  await patient.goto("/notes");
  await approve(patient);
  await button(doctor, "Finish consult").click();
  await expect(button(doctor, "Not yet")).toBeFocused();
  await expect(doctor.getByText("Delete Ana's shared notes and this session's staff log?")).toBeVisible();
});

const endedLine = (page: Page) => page.getByText("Your session with Dr. Lim has ended. Your check-ins are still on this device.");

test("after finishing on one device, My notes says the session ended, also after a reload", async ({ page }) => {
  await oneDevice(page);
  await button(page, "Finish consult").click();
  await button(page, "Yes, delete").click();
  await page.goto("/notes");
  await expect(endedLine(page)).toBeVisible();
  await page.reload();
  await expect(endedLine(page)).toBeVisible();
  await expect(page.getByText("Taken back.")).toHaveCount(0);
});

test("after the doctor finishes, Ana's phone says so by itself, and checking does not disturb the doctor page", async ({ browser }) => {
  test.setTimeout(75_000); // it waits through real checks
  const { doctor, patient } = await connect(browser);
  await patient.goto("/notes");
  await approve(patient);
  await expect(starters(doctor)).toBeVisible({ timeout: 5000 });
  const talked = button(doctor, "Talked about").first();
  await talked.click();
  // Two repeat copies go by. The doctor page keeps its starters and marks.
  for (let i = 0; i < 2; i++) await patient.waitForResponse((r) => r.url().endsWith("/api/session") && r.request().method() === "PUT", { timeout: 15_000 });
  await expect(talked).toHaveAttribute("aria-pressed", "true");
  await button(doctor, "Finish consult").click();
  await button(doctor, "Yes, delete").click();
  await expect(doctor.getByRole("heading", { name: "Consult finished." })).toBeVisible();
  await expect(endedLine(patient)).toBeVisible({ timeout: 15_000 });
  await patient.reload();
  await expect(endedLine(patient)).toBeVisible();
});
