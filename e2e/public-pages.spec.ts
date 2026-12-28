import { expect, test, type Page } from "@playwright/test";
import { expectFits, watchConsole } from "./helpers";

const logo = (page: Page) => page.getByRole("banner").getByRole("link", { name: "Kumusta" });

test("an unknown address shows the logo, the hotline and a way home", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn't here." })).toBeVisible();
  await expect(logo(page)).toBeVisible();
  await expect(page.getByRole("link", { name: "Call NCMH 1553" })).toBeVisible();
  await expectFits(page);
  await page.getByRole("link", { name: "Go to Kumusta" }).click();
  await expect(page).toHaveURL("/");
});

test("a shared link has a title, a description and a 1200 x 630 picture", async ({ page, request }) => {
  await page.goto("/");
  const meta = (name: string) => page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute("content");
  expect(await meta("og:title")).toBe("Kumusta");
  expect(await meta("og:description")).toContain("One page for your doctor");
  expect(await meta("twitter:card")).toBe("summary_large_image");

  const image = (await meta("og:image"))!;
  expect(image).toMatch(/^https?:\/\//);
  // The address names the public site, so the file is read from this server.
  const { pathname, search } = new URL(image);
  const reply = await request.get(pathname + search);
  expect(reply.headers()["content-type"]).toBe("image/png");
  const png = await reply.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("the app can be added to a home screen", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Kumusta", display: "standalone", start_url: "/" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});

for (const path of ["/inbox", "/join"]) {
  test(`${path} has the logo link and fits`, async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto(path);
    await expect(logo(page)).toHaveAttribute("href", "/");
    await expectFits(page);
    expect(errors).toEqual([]);
  });
}

test("no screen calls itself a demo, and the old tour address still works", async ({ page }) => {
  const seen = async () => {
    const { text, labels } = await page.evaluate(() => ({
      text: document.title + document.body.innerText,
      labels: [...document.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label")).join(" "),
    }));
    expect(text + labels, page.url()).not.toMatch(/\bdemo\b/i);
  };
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("no real clinic is alerted")).toBeVisible();
  await seen();
  await page.getByRole("button", { name: "Okay, I understand" }).click();
  for (const path of ["/", "/notes", "/ai-view", "/learned", "/phq", "/doctor", "/staff", "/inbox", "/join", "/demo"]) {
    await page.goto(path);
    await expect(page.locator("main, h1").first()).toBeVisible();
    await seen();
  }
  await expect(page).toHaveURL("/tour");
});

test("the tour shows the real screens, and starting needs no scrolling", async ({ page }) => {
  await page.goto("/tour");
  await expect(page.getByRole("button", { name: "Start as Ana" })).toBeInViewport({ ratio: 1 });
  const pictures = page.locator("main img");
  await expect(pictures).toHaveCount(3);
  for (const picture of await pictures.all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
  await expectFits(page);
});
