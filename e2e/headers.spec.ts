import { expect, test } from "@playwright/test";

const expected = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "x-frame-options": "DENY",
  "content-security-policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
};

for (const [path, status] of [["/", 200], ["/api/care", 400]] as const) {
  test(`${path} carries the security headers`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(status);
    expect(res.headers()).toMatchObject(expected);
    expect(res.headers()["x-powered-by"]).toBeUndefined();
  });
}
