// node brand/check.mjs : fails on a raw colour in the app outside the drawings, or a colour pair with too little contrast.
import { readFileSync, readdirSync } from "node:fs";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const problems = [];

// 1. Raw colours. Drawings, the QR code and the browser's own files need them.
const src = readdirSync(new URL("../src/", import.meta.url), { recursive: true, encoding: "utf8" });
for (const f of src.filter((f) => f.endsWith(".tsx") && !/components\/art\.tsx$|app\/layout\.tsx$/.test(f))) {
  read(`../src/${f}`).split("\n").forEach((l, i) => /["'[:(]#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(/i.test(l) && problems.push(`src/${f}:${i + 1} raw colour: ${l.trim().slice(0, 90)}`));
}

// 2. Contrast
const tokens = Object.fromEntries([...read("tokens.css").matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const need = (min, list) => list.split(",").forEach((pair) => {
  const [a, b] = pair.trim().split(" on ");
  if (!tokens[a] || !tokens[b]) return problems.push(`unknown token in "${pair.trim()}"`);
  const r = ratio(tokens[a], tokens[b]);
  console.log(`${r.toFixed(2).padStart(6)}  (needs ${min})  ${a} on ${b}`);
  if (r < min) problems.push(`contrast ${r.toFixed(2)} < ${min}: ${a} on ${b}`);
});
need(4.5, `ink on bg, ink on surface, ink on accent-soft, ink on gold-soft, ink on danger-soft, ink on good, ink on okay, ink on hard,
  muted on bg, muted on surface, muted on line, muted on gold-soft, accent on bg, accent on surface, accent on accent-soft, on-accent on accent, on-accent on accent-strong,
  on-deep on deep, on-deep on deep-raised, on-deep-muted on deep, on-deep-muted on deep-raised, danger on danger-soft, danger on surface, danger on bg, ink on card, muted on card, accent on card, danger on card, on-peach on peach, on-deep on accent, accent on gold-soft, on-deep on leaf, muted on accent-soft, accent-strong on accent-soft, accent-strong on ring-deep`);
need(3, `field on bg, field on surface, accent on bg, focus on bg, focus on surface, focus on accent-soft, focus-deep on deep, focus-deep on deep-raised, ring-deep on deep, field on card, focus on card, danger on surface`);

if (problems.length) { console.error("\n" + problems.join("\n")); process.exit(1); }
// Gold is only for thin decorative lines and the logo, so it has no pair here.
console.log("\nTokens only, contrast fine.");
