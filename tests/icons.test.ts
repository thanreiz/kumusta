import { readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Icon, eventIcon, iconNames } from "@/components/icon";
import calendar from "../data/calendar.json";

const draw = (props: Parameters<typeof Icon>[0]) => renderToStaticMarkup(createElement(Icon, props));

// specs/icons.md, items 1 to 3
test("every icon is one drawing that screen readers skip", () => {
  expect(iconNames.length).toBeGreaterThan(30);
  const seen = new Set(iconNames.map((name) => draw({ name })));
  expect(seen.size).toBe(iconNames.length);
  for (const name of iconNames) expect(draw({ name }), name).toMatch(/^<svg[^>]*aria-hidden="true"/);
});

test("filled is a different drawing, for something that is on", () => {
  for (const name of ["checkin", "notes", "eye", "learned", "star"] as const) expect(draw({ name, filled: true }), name).not.toBe(draw({ name }));
});

test("every demo event has an icon of its own kind", () => {
  for (const e of calendar) expect(eventIcon(e.title), e.title).not.toBe("calendar");
  expect(eventIcon("Something else")).toBe("calendar");
});

test("only icon.tsx takes icons from the library", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
  expect(files.filter((f) => readFileSync(`src/${f}`, "utf8").includes("@phosphor-icons"))).toEqual(["components/icon.tsx"]);
});
