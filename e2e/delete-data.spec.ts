import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { DOCTOR_KEY, INBOX_KEY, LINK_KEY } from "../src/lib/session-types";
import { begin, start } from "./helpers";

// specs/delete-my-data.md

const MARKER = "Purple umbrella on the windowsill";
const ENDED = "This session has ended. Invite your patient again.";
const DONE = "Your data is deleted.";
const WAITING = "Deleted from this device.";
const DONE_TEXT = "It is gone from this device and from our server.";
const WAITING_TEXT = "We can't reach our server yet. Keep Kumusta open and we'll keep trying. Your doctor can't open that copy after 24 hours.";
const NO_LONGER = "Dr. Lim will no longer see your notes.";
/** A made-up doctor session in the patient's own browser, which deleting must leave alone. */
const OWN_DOCTOR = JSON.stringify({ doctorToken: "d".repeat(32), inviteToken: "i".repeat(32), expiresAt: "2099-01-01T00:00:00.000Z" });

const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const button = (page: Page | Locator, name: string | RegExp) => page.getByRole("button", { name, exact: true });
const hotline = (page: Page) => page.getByRole("link", { name: /1553/ });
const dialogOf = (page: Page) => page.getByRole("dialog", { name: "Delete everything?" });

/** By keyboard, because Safari does not focus a button that was only clicked. */
async function press(target: Locator) {
  await target.focus();
  await target.press("Enter");
}

/** Console errors and warnings. `expected` drops only the browser's own line for a request a test failed on purpose. */
function watch(page: Page, expected?: (text: string, url: string) => boolean) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()) && !expected?.(m.text(), m.location().url)) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const failedDelete = (text: string, url: string) => url.endsWith("/api/session") && /^Failed to load resource: the server responded with a status of 500\b/.test(text);

const stored = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [localStorage, sessionStorage].flatMap((s, i) =>
        Object.keys(s)
          .filter((k) => k.startsWith("kumusta"))
          .map((k) => [`${i ? "session:" : ""}${k}`, s.getItem(k)!] as const),
      ),
    ),
  );

/** No patient key at all. The doctor's own key is exactly as it was. */
async function expectOnlyDoctorLeft(page: Page) {
  await expect.poll(() => stored(page)).toEqual({ [DOCTOR_KEY]: OWN_DOCTOR });
}

/** A line the patient typed, older-version keys, an inbox invite and a doctor session in the same browser. */
async function addData(page: Page) {
  await page.getByRole("button", { name: "Tell me more" }).click();
  await page.getByRole("textbox").fill(MARKER);
  await button(page, "Okay").click();
  await expect(page.getByRole("heading", { name: "Saved." })).toBeVisible();
  await page.evaluate(
    ([doctorKey, doctor, inboxKey]) => {
      localStorage.setItem(doctorKey, doctor);
      localStorage.setItem(inboxKey, "i".repeat(32));
      localStorage.setItem("kumusta:v1", "{}");
      localStorage.setItem("kumusta:v2", "{}");
    },
    [DOCTOR_KEY, OWN_DOCTOR, INBOX_KEY] as const,
  );
  expect(JSON.stringify(await stored(page))).toContain(MARKER);
}

async function openLearned(page: Page) {
  await page.getByRole("link", { name: "Learned" }).click();
  await expect(heading(page, "What Kumusta learned")).toBeVisible();
}

async function openDialog(page: Page) {
  await expect(button(page, "Delete my data")).toBeVisible();
  await press(button(page, "Delete my data"));
  await expect(dialogOf(page)).toBeVisible();
}

async function deleteEverything(page: Page) {
  await openDialog(page);
  await press(button(dialogOf(page), "Delete everything"));
}

/** Doctor and patient in separate browsers. The patient accepts, types a line and opens the Learned page. */
async function connected(browser: Browser, expected?: (text: string, url: string) => boolean) {
  const doctor = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const patient = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  const errors = [watch(doctor), watch(patient, expected)];
  await doctor.goto("/doctor");
  await doctor.getByRole("button", { name: "Invite patient" }).click();
  await patient.goto((await doctor.getByRole("link", { name: "Open Ana’s inbox" }).getAttribute("href"))!);
  await patient.getByRole("button", { name: /Dr\. Lim wants to connect with you/ }).click();
  await patient.getByRole("link", { name: "Open Kumusta" }).click();
  await button(patient, "Accept").click();
  await begin(patient);
  await expect(patient.getByText("Connected to Dr. Lim")).toBeVisible();
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible({ timeout: 8000 });
  await addData(patient);
  await openLearned(patient);
  return { doctor, patient, errors };
}

/** Makes every server delete fail until `recover` is called. */
async function breakDeletes(page: Page) {
  const seen = { tries: 0 };
  const handler = (route: import("@playwright/test").Route) => {
    if (route.request().method() !== "DELETE") return route.continue();
    seen.tries++;
    return route.fulfill({ status: 500, body: "" });
  };
  await page.route("**/api/session", handler);
  return { seen, recover: () => page.unroute("**/api/session", handler) };
}

/** Remembers if the Done heading was ever on the page, however briefly. */
const watchForDone = (page: Page) =>
  page.evaluate((done) => {
    const w = window as typeof window & { sawDone?: boolean };
    w.sawDone = false;
    new MutationObserver(() => {
      if ([...document.querySelectorAll("h1, h2, h3")].some((h) => h.textContent === done)) w.sawDone = true;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }, DONE);
const sawDone = (page: Page) => page.evaluate(() => (window as typeof window & { sawDone?: boolean }).sawDone);

/** The heading of the Done screen has focus, or a live region says it. A change that arrives on its own may do either. */
async function expectAnnounced(page: Page) {
  await expect
    .poll(() =>
      page.evaluate((done) => {
        const focused = document.activeElement;
        if (focused?.matches("h1, h2, h3") && focused.textContent === done) return true;
        return [...document.querySelectorAll("[role=status], [role=alert], [aria-live]")].some((el) => el.textContent?.includes(done));
      }, DONE),
    )
    .toBe(true);
}

async function expectDoneScreen(page: Page, timeout = 5000) {
  await expect(heading(page, DONE)).toBeVisible({ timeout });
  await expect(page.getByText(DONE_TEXT)).toBeVisible();
  await expect(button(page, "Start again")).toBeVisible();
  await expect(hotline(page)).toBeVisible();
  await expect(heading(page, WAITING)).toHaveCount(0);
}

async function expectWaitingScreen(page: Page) {
  await expect(heading(page, WAITING)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(WAITING_TEXT)).toBeVisible();
  await expect(button(page, "Start again")).toBeVisible();
  await expect(hotline(page)).toBeVisible();
  await expect(heading(page, DONE)).toHaveCount(0);
}

async function expectOpener(page: Page) {
  await expect(heading(page, "Kumusta?")).toBeVisible();
  await expect(button(page, "Start")).toBeVisible();
  await expect(page.getByText(MARKER)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Your data is deleted|Deleted from this device/ })).toHaveCount(0);
}

/** A new demo after deleting: the made-up check-ins are back and nothing the patient typed is. */
async function expectFreshDemo(page: Page) {
  await begin(page);
  // By the tab, not goto, so no page load is cut off halfway.
  await page.getByRole("link", { name: "My notes" }).click();
  await expect(page.getByRole("region", { name: "Family dinner" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(MARKER);
  expect(JSON.stringify(await stored(page))).not.toContain(MARKER);
}

/** Waits for fonts, then until the page's measurements stop changing for a few frames. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    const read = () =>
      [...document.querySelectorAll("main, dialog, h1, h2, button, a")]
        .map((el) => {
          const r = el.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height].map(Math.round);
        })
        .join() + document.documentElement.scrollWidth;
    let last = read();
    for (let same = 0, frames = 0; same < 3 && frames < 120; frames++) {
      await frame();
      const next = read();
      same = next === last ? same + 1 : 0;
      last = next;
    }
  });

/** At least 44 px both ways, no sideways scroll, at normal and at 200% text. */
async function expectLayout(page: Page, state: string, targets: Locator[], dialog?: Locator) {
  for (const size of ["", "200%"]) {
    const label = `${state}${size && `, ${size} text`}`;
    await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
    await expect(async () => {
      await settle(page);
      const width = page.viewportSize()!.width;
      expect(await page.evaluate((w) => document.documentElement.scrollWidth - w, width), label).toBeLessThanOrEqual(0);
      if (dialog) {
        expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth), `dialog, ${label}`).toBeLessThanOrEqual(0);
      }
      for (const target of targets) {
        await target.scrollIntoViewIfNeeded();
        const box = (await target.boundingBox())!;
        expect(Math.round(box.height), `height, ${label}`).toBeGreaterThanOrEqual(44);
        expect(Math.round(box.width), `width, ${label}`).toBeGreaterThanOrEqual(44);
        expect(box.x, `left edge, ${label}`).toBeGreaterThanOrEqual(-0.5);
        expect(box.x + box.width, `right edge, ${label}`).toBeLessThanOrEqual(width + 0.5);
        await expect(target, label).toBeInViewport();
      }
    }).toPass({ timeout: 5000 });
  }
  await page.evaluate(() => (document.documentElement.style.fontSize = ""));
}

test("delete: the card is last before the hotline, and Keep and Escape change nothing", async ({ page }) => {
  const errors = watch(page);
  const writes: string[] = [];
  page.on("request", (r) => r.url().includes("/api/") && r.method() !== "GET" && writes.push(`${r.method()} ${r.url()}`));
  await start(page);
  await addData(page);
  await openLearned(page);

  await expect(button(page, "Delete my data")).toBeVisible();
  await expect(heading(page, "Delete my data")).toBeVisible();
  const card = page.locator("main section").filter({ has: heading(page, "Delete my data") });
  await expect(card).toContainText("Deletes your check-ins, notes and answers from this device, and what you shared from our server.");
  await expect(hotline(page)).toBeVisible();
  expect(
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll("main section")].filter((s) => !s.closest("dialog"));
      const last = cards[cards.length - 1];
      const phone = document.querySelector('a[href="tel:1553"]')!;
      return { title: last.querySelector("h2, h3")?.textContent, beforeHotline: Boolean(last.compareDocumentPosition(phone) & Node.DOCUMENT_POSITION_FOLLOWING) };
    }),
  ).toEqual({ title: "Delete my data", beforeHotline: true });

  const before = await stored(page);
  const dialog = dialogOf(page);
  for (const close of ["Keep my data", "Escape"] as const) {
    await openDialog(page);
    await expect(button(dialog, "Keep my data")).toBeFocused();
    await expect(dialog).toContainText("Your check-ins, notes and answers will be deleted.");
    await expect(dialog).toContainText("You can't undo this.");
    await expect(dialog).not.toContainText("will no longer see");
    if (close === "Escape") await page.keyboard.press("Escape");
    else await press(button(dialog, close));
    await expect(dialog).toBeHidden();
    await expect(button(page, "Delete my data")).toBeFocused();
    expect(await stored(page), close).toEqual(before);
  }

  await openDialog(page);
  await settle(page);
  const keep = (await button(dialog, "Keep my data").boundingBox())!;
  const erase = button(dialog, "Delete everything");
  expect((await erase.boundingBox())!.y, "stacked").toBeGreaterThanOrEqual(keep.y + keep.height);
  const colours = await erase.evaluate((el) => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.cssText = "background-color: var(--color-danger); color: white";
    const want = [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).color];
    probe.remove();
    return { got: [getComputedStyle(el).backgroundColor, getComputedStyle(el).color], want };
  });
  expect(colours.got).toEqual(colours.want);
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test("delete: never connected sees Done with no failed request, and a reload shows the opener", async ({ page }) => {
  const errors = watch(page);
  const failed: string[] = [];
  page.on("requestfailed", (r) => r.url().includes("/api/") && failed.push(`${r.method()} ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`));
  await start(page);
  await addData(page);
  await openLearned(page);
  await deleteEverything(page);

  await expectDoneScreen(page);
  await expect(heading(page, DONE)).toBeFocused();
  await expectOnlyDoctorLeft(page);
  await expect(page.locator("body")).not.toContainText(MARKER);
  expect(failed).toEqual([]);

  await page.reload();
  await expectOpener(page);
  await expectOnlyDoctorLeft(page);
  await expectFreshDemo(page);
  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});

test("delete: targets are 44 px and nothing scrolls sideways, also at 200% text", async ({ page }) => {
  const errors = watch(page);
  await start(page);
  await openLearned(page);
  await expect(button(page, "Delete my data")).toBeVisible();
  await expectLayout(page, "Learned", [button(page, "Delete my data"), hotline(page)]);
  await openDialog(page);
  const dialog = dialogOf(page);
  await expectLayout(page, "dialog", [button(dialog, "Keep my data"), button(dialog, "Delete everything")], dialog);
  await press(button(dialog, "Delete everything"));
  await expectDoneScreen(page);
  await expectLayout(page, "done", [button(page, "Start again"), hotline(page)]);
  await press(button(page, "Start again"));
  await expectOpener(page);
  expect(errors).toEqual([]);
});

test("delete: connected, the doctor's session ends and only the doctor's own key stays", async ({ browser }) => {
  const { doctor, patient, errors } = await connected(browser);
  expect((await stored(patient))[LINK_KEY]).toBeTruthy();

  await openDialog(patient);
  const dialog = dialogOf(patient);
  await expect(dialog).toContainText(NO_LONGER);
  const before = await stored(patient);
  await patient.keyboard.press("Escape");
  await expect(button(patient, "Delete my data")).toBeFocused();
  expect(await stored(patient)).toEqual(before);
  await expect(doctor.getByText("Connected, no notes yet")).toBeVisible();

  // Hold the server delete, to see the step in between.
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await patient.route("**/api/session", async (route) => {
    if (route.request().method() === "DELETE") await held;
    await route.continue();
  });
  await deleteEverything(patient);
  await expect(patient.getByText("Deleting…").first()).toBeVisible();
  await expect(heading(patient, DONE)).toHaveCount(0);
  const during = await stored(patient);
  expect(during[LINK_KEY]).toBeUndefined();
  expect(during["kumusta:v3"]).toBeUndefined();
  expect(JSON.stringify(during)).not.toContain(MARKER);
  release();

  await expectDoneScreen(patient);
  await expect(heading(patient, DONE)).toBeFocused();
  await expectOnlyDoctorLeft(patient);
  await expect(doctor.getByText(ENDED)).toBeVisible({ timeout: 8000 });

  await press(button(patient, "Start again"));
  await expectOpener(patient);
  await patient.reload();
  await expectOpener(patient);
  await expectOnlyDoctorLeft(patient);
  await expectFreshDemo(patient);
  await expect(patient.getByText("Connected to Dr. Lim")).toHaveCount(0);
  expect(errors.flat()).toEqual([]);
});

test("delete: a failing server shows the waiting screen, then Done without a reload", async ({ browser }) => {
  test.setTimeout(90_000);
  const { doctor, patient, errors } = await connected(browser, failedDelete);
  const server = await breakDeletes(patient);
  await watchForDone(patient);
  await deleteEverything(patient);

  await expectWaitingScreen(patient);
  await expect(heading(patient, WAITING)).toBeFocused();
  expect(JSON.stringify(await stored(patient))).not.toContain(MARKER);
  await expectLayout(patient, "waiting", [button(patient, "Start again"), hotline(patient)]);
  // It has tried again and failed, and still does not say it is done.
  await expect.poll(() => server.seen.tries, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
  await expectWaitingScreen(patient);
  expect(await sawDone(patient)).toBe(false);
  await expect(doctor.getByText(ENDED)).toHaveCount(0);

  await server.recover();
  // The longest wait between two tries is 30 seconds.
  await expectDoneScreen(patient, 35_000);
  await expectAnnounced(patient);
  await expectOnlyDoctorLeft(patient);
  await expect(doctor.getByText(ENDED)).toBeVisible({ timeout: 8000 });
  expect(errors.flat()).toEqual([]);
});

test("delete: offline shows the waiting screen, then Done once back online", async ({ browser }) => {
  test.setTimeout(60_000);
  const { doctor, patient, errors } = await connected(browser);
  await patient.context().setOffline(true);
  await watchForDone(patient);
  await deleteEverything(patient);

  await expectWaitingScreen(patient);
  await expect(heading(patient, WAITING)).toBeFocused();
  expect(JSON.stringify(await stored(patient))).not.toContain(MARKER);
  expect(await sawDone(patient)).toBe(false);

  await patient.context().setOffline(false);
  await expectDoneScreen(patient, 35_000);
  await expectAnnounced(patient);
  await expectOnlyDoctorLeft(patient);
  await expect(doctor.getByText(ENDED)).toBeVisible({ timeout: 8000 });
  expect(errors.flat()).toEqual([]);
});

test("delete: Start again while waiting still ends the doctor's session", async ({ browser }) => {
  test.setTimeout(90_000);
  const { doctor, patient, errors } = await connected(browser, failedDelete);
  const server = await breakDeletes(patient);
  await deleteEverything(patient);
  await expectWaitingScreen(patient);

  await press(button(patient, "Start again"));
  await expectOpener(patient);
  const tries = server.seen.tries;
  await expect.poll(() => server.seen.tries, { timeout: 35_000 }).toBeGreaterThan(tries);
  await expect(doctor.getByText(ENDED)).toHaveCount(0);

  await server.recover();
  // Nothing more is touched or reloaded on the patient's side.
  await expect(doctor.getByText(ENDED)).toBeVisible({ timeout: 40_000 });
  await expectOpener(patient);
  await expectOnlyDoctorLeft(patient);

  await patient.reload();
  await expectOpener(patient);
  await expectFreshDemo(patient);
  expect(errors.flat()).toEqual([]);
});
