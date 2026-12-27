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

  test("good moments come first, with every check-in behind them", () => {
    const [good] = patterns(base);
    expect(good).toMatchObject({ id: "good", text: "These felt good", count: 3 });
    expect(good.entries.map((e) => e.eventId)).toHaveLength(3);
    expect(good.entries.every((e) => e.tap === "good")).toBe(true);
  });

  test("harder days are one pattern, with the check-ins of each day", () => {
    const days = patterns(base).filter((p) => p.id === "days");
    expect(days).toHaveLength(1);
    expect(days[0].text).toBe("Mondays, Thursdays and Fridays may be harder for you");
    expect(days[0].days!.map((d) => [d.day, d.entries.length])).toEqual([["Monday", 2], ["Thursday", 2], ["Friday", 2]]);
    expect(patterns(forgetPattern(base, "days")).some((p) => p.id === "days")).toBe(false);
  });

  test("a day forgotten before the days were merged stays forgotten", () => {
    const s = { ...base, learned: { "day-Monday": null } };
    expect(patterns(s).find((p) => p.id === "days")!.text).toBe("Thursdays and Fridays may be harder for you");
  });

  test("every pattern shows as many check-ins as it counts, newest first", () => {
    for (const p of patterns(base)) {
      expect(p.entries).toHaveLength(p.count);
      const at = p.entries.map((e) => Date.parse(e.at));
      expect(at).toEqual([...at].sort((a, b) => b - a));
    }
  });

  test("removed check-ins teach nothing", () => {
    const empty = shareable(base).reduce((s, e) => removeEntry(s, e.eventId), base);
    expect(patterns(empty)).toEqual([]);
  });
});
