import { classify } from "./safety";
import type { Shared } from "./payload";
import type { Approval } from "./state";

export type Part = { text: string; found: boolean };
export type Found = ({ from: "check-in"; entry: Shared } | { from: "about" }) & { tier: "serious" | "risky"; parts: Part[] };

const sentences = (line: string) => (line.match(/[^.!?]*[.!?]*\s*/g) ?? []).filter(Boolean);

/** Splits a line into sentences and marks the ones that match alone. If none does, the whole line counts. */
function split(line: string): Part[] {
  const parts = sentences(line).map((text) => ({ text, found: classify(text) !== "none" }));
  return parts.some((p) => p.found) ? parts : parts.map((p) => ({ ...p, found: true }));
}

/** What Ana approved that sounds serious: the checks of the safety screen, run on the approved copy only. Serious first, then risky, newest first. */
export function readFirst(approval: Approval): Found[] {
  const lines: { at: number; found: Found }[] = [];
  for (const entry of approval.entries) {
    const tier = classify(entry.line);
    if (tier !== "none") lines.push({ at: Date.parse(entry.at), found: { from: "check-in", entry, tier, parts: split(entry.line) } });
  }
  const tier = classify(approval.about ?? "");
  if (tier !== "none") lines.push({ at: Date.parse(approval.at), found: { from: "about", tier, parts: split(approval.about) } });
  const rank = (f: Found) => (f.tier === "serious" ? 0 : 1);
  return lines.sort((a, b) => rank(a.found) - rank(b.found) || b.at - a.at).map((l) => l.found);
}

/** True for a shared check-in the card shows. */
export const isFound = (e: Shared) => classify(e.line) !== "none";
