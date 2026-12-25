import { describe, expect, test } from "vitest";
import { editPattern, forgetPattern, patterns } from "@/lib/learned";
import { removeEntry, shareable } from "@/lib/notes";
import { initialState } from "@/lib/state";

const base = initialState();

describe("what Kumusta learned", () => {
  test("finds patterns in the seed check-ins, each with a count", () => {
    const found = patterns(base);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((p) => p.count >= 1)).toBe(true);
  });

  test("the patient can rewrite or forget a pattern", () => {
    const [first] = patterns(base);
    expect(patterns(editPattern(base, first.id, "Sarili kong salita"))[0].text).toBe("Sarili kong salita");
    expect(patterns(editPattern(base, first.id, "  "))[0].text).toBe(first.text);
    expect(patterns(forgetPattern(base, first.id)).map((p) => p.id)).not.toContain(first.id);
  });

  test("rewritten text is safety checked", () => {
    const [first] = patterns(base);
    const s = editPattern(base, first.id, "gusto ko na magpakamatay");
    expect(s.crisis?.tier).toBe("serious");
    expect(s.alerts).toHaveLength(1);
  });

  test("removed check-ins teach nothing", () => {
    const empty = shareable(base).reduce((s, e) => removeEntry(s, e.eventId), base);
    expect(patterns(empty)).toEqual([]);
  });
});
