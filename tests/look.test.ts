import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const read = (path: string) =>
  new Map([...readFileSync(path, "utf8").matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value.trim()] as const));

// specs/lantern-look.md, item 1. Tailwind calls the 16 px size "base".
test("the app uses the brand's values", () => {
  const brand = read("brand/tokens.css");
  const app = read("src/app/globals.css");
  const shared = [...brand].filter(([name]) => /^(color|text|radius|shadow)-/.test(name) && name !== "radius-round");
  expect(shared.length).toBeGreaterThan(30);
  for (const [name, value] of shared) expect(app.get(name === "text-md" ? "text-base" : name), name).toBe(value);
});
