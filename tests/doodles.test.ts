import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = "src/art";
const css = readFileSync("src/app/globals.css", "utf8");
const token = (name: string) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))![1];
const source = (readdirSync("src", { recursive: true }) as string[])
  .filter((f) => f.endsWith(".tsx") && !f.endsWith("doodle.tsx"))
  .map((f) => readFileSync(join("src", f), "utf8"))
  .join("\n");

describe("the hand-drawn pictures", () => {
  it("every picture that is used exists, and every file is used", () => {
    const used = new Set([...source.matchAll(/<Doodle name="([a-z-]+)"|"(green-[a-z]+)"/g)].map((m) => `${m[1] ?? m[2]}.svg`));
    expect([...used].sort()).toEqual(readdirSync(dir).sort());
    expect(used.size).toBe(12);
  });

  it("files are small, use only our ink and green, filled with the page colour on dark green, and carry no script or outside link", () => {
    for (const file of readdirSync(dir)) {
      const svg = readFileSync(join(dir, file), "utf8");
      expect(svg.length, file).toBeLessThan(120_000);
      const colours = [token("ink"), token("good"), ...(file.startsWith("green-") ? [token("bg")] : [])];
      expect(new Set(svg.match(/#[0-9a-f]{3,8}\b/gi)), file).toEqual(new Set(colours));
      expect(svg, file).not.toMatch(/<script|<image|<foreignObject|\son\w+=|href=/i);
    }
  });

  it("the drawn hands are gone", () => {
    expect(source).not.toMatch(/HandsBadge|<Hands|pose=/);
  });
});
