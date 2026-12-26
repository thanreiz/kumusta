import { describe, expect, it } from "vitest";
import type { Shared } from "@/lib/payload";
import { makeStarters } from "@/lib/starters";

const e = (id: string, tap: Shared["tap"], line: string, day: number, title = `Event ${id}`): Shared => ({
  id,
  tap,
  line,
  title,
  at: `2026-12-${day}T12:00:00+08:00`,
});

const texts = (entries: Shared[], topic: string | null) => makeStarters(entries, topic).map((s) => s.text);

const tired = e("a", "okay", "I'm really tired, I barely slept.", 24);
const cried = e("b", "hard", "I cried in the restroom.", 23);
const good = e("c", "good", "I felt lighter.", 22);
const anytime = "now-1798372800000-1";

describe("starters", () => {
  it.each([tired, cried, good])("quotes the starred note once: $id", (topic) => {
    const out = makeStarters([tired, cried, good], topic.id);
    expect(out).toHaveLength(3);
    const quoted = topic.line.replace(/\.$/, "");
    expect(out.filter((s) => s.text.includes(quoted))).toHaveLength(1);
    expect(out[0].sourceIds).toEqual([topic.id]);
  });

  it("never writes (no note)", () => {
    const bare = [e("a", "hard", "", 24), e("b", "good", "", 23), e("c", "okay", "", 22)];
    for (const topic of [null, "a", "b", "c"]) {
      const out = texts(bare, topic);
      expect(out).toHaveLength(3);
      expect(out.join(" ")).not.toMatch(/no note|\(\)|: \./i);
    }
  });

  it("gives three with a single starred check-in", () => {
    expect(texts([tired], tired.id)).toHaveLength(3);
    expect(texts([e("a", "okay", "", 24)], null)).toHaveLength(3);
  });

  it.each([
    ["marked", "okay", "Fine.", anytime, "talk about: a quick check-in (“Fine”)"],
    ["mismatch", "okay", "So tired.", null, "in a quick check-in but wrote"],
    ["hard", "hard", "Bad day.", null, "They tapped “hard” in a quick check-in (“Bad day”)"],
    ["good", "good", "Nice.", null, "They tapped “good” in a quick check-in (“Nice”)"],
    ["latest", "okay", "Fine.", null, "Latest quick check-in: “Fine”"],
  ] as const)("reads well for a quick check-in: %s", (_, tap, line, topic, expected) => {
    const out = texts([e(anytime, tap, line, 24, "Quick check-in")], topic).join(" ");
    expect(out).toContain(expected);
    expect(out).not.toContain("Quick check-in");
  });
});
