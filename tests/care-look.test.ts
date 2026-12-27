import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";

// specs/care-look.md, items 1 and 2
test("every colour pair has enough contrast", () => {
  expect(() => execFileSync("node", ["brand/check.mjs"], { stdio: "pipe" })).not.toThrow();
});

test("nothing of the lantern look is left on the screens", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx|css|txt)$/.test(f));
  const left = files.filter((f) => /parol|lantern|garland|starface|-night|montserrat|poppins/i.test(readFileSync(`src/${f}`, "utf8")));
  expect(left).toEqual([]);
});
