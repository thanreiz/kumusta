import { describe, expect, test } from "vitest";
import { editPattern, forgetPattern, inHerWords, patterns } from "@/lib/learned";
import { removeEntry, shareable } from "@/lib/notes";
import { initialState, type Tap } from "@/lib/state";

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

  const behind = (s: typeof base, id: string) => patterns(s).find((p) => p.id === id)?.entries.map((e) => e.eventId);
  const tapped = (tap: Tap, ...ids: string[]) => ({ ...base, entries: base.entries.map((e) => (ids.includes(e.eventId) ? { ...e, tap } : e)) });

  test("good moments with friends come first, with every check-in behind them", () => {
    expect(patterns(base)[0].text).toBe("Time with friends feels good to you");
    expect(behind(base, "friends")).toEqual(["e15", "e11", "e04"]);
    // They are all said already.
    expect(behind(base, "good")).toBeUndefined();
  });

  test("a good moment without friends is still named", () => {
    const s = tapped("good", "e05");
    expect(patterns(s).find((p) => p.id === "good")!.text).toBe("You felt good at Overtime on the report");
    expect(behind(s, "friends")).toHaveLength(3);
  });

  test("one good moment with friends is named, not called a pattern", () => {
    const s = tapped("okay", "e11", "e15");
    expect(behind(s, "friends")).toBeUndefined();
    expect(behind(s, "good")).toEqual(["e04"]);
  });

  test("family and the trip home come only from check-ins that were heavy", () => {
    expect(patterns(base).find((p) => p.id === "family")!.text).toBe("Family get-togethers can feel heavy");
    expect(behind(base, "family")).toEqual(["e14", "e12"]);
    expect(patterns(base).find((p) => p.id === "home")!.text).toBe("The trip home can be a hard part of your day");
    expect(behind(base, "home")).toEqual(["e09", "e02"]);
  });

  test("one heavy moment is not called a pattern", () => {
    const s = { ...base, entries: base.entries.map((e) => (e.eventId === "e12" ? { ...e, tap: "good" as const, line: "We laughed." } : e)) };
    expect(behind(s, "family")).toBeUndefined();
  });

  test("a good tap with heavy words still counts as heavy", () => {
    expect(behind(tapped("good", "e12"), "family")).toEqual(["e14", "e12"]);
  });

  test("her own words are exact, from a good check-in, and gone once it is removed", () => {
    const words = inHerWords(base)!;
    expect(words).toEqual({ text: "I felt lighter", title: "Coffee with Migs" });
    expect(base.entries.find((e) => e.eventId === "e11")!.line).toContain(words.text);
    expect(inHerWords(removeEntry(base, "e11"))?.title).not.toBe("Coffee with Migs");
  });

  test("harder days are one pattern, with the check-ins of all of them", () => {
    const days = patterns(base).filter((p) => p.id === "days");
    expect(days).toHaveLength(1);
    expect(days[0].text).toBe("Mondays, Thursdays and Fridays may be harder for you");
    expect(days[0].count).toBe(6);
    expect(patterns(forgetPattern(base, "days")).some((p) => p.id === "days")).toBe(false);
  });

  test("a day forgotten before the days were merged stays forgotten", () => {
    const s = { ...base, learned: { "day-Monday": null } };
    expect(patterns(s).find((p) => p.id === "days")!.text).toBe("Thursdays and Fridays may be harder for you");
  });

  test("the stronger words are part of the sentence, until the patient rewrites it", () => {
    for (const p of patterns(base)) expect(p.text).toContain(p.strong);
    const [first] = patterns(base);
    expect(patterns(editPattern(base, first.id, "My own words"))[0].strong).toBe("");
  });

  test("the tap in the sentence is one she used", () => {
    expect(patterns(base).find((p) => p.id === "mismatch")!.text).toBe("Sometimes you tap “okay” when your words sound heavy");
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
