import { describe, expect, it } from "vitest";
import { aiView } from "@/lib/ai-view";
import { swapped } from "@/lib/deidentify";
import { removeEntry } from "@/lib/notes";
import { initialState } from "@/lib/state";

// specs/ai-view-look.md
const sample = initialState();

describe("what the AI view lists", () => {
  it("splits the check-ins into replaced and untouched, newest first, none lost", () => {
    const v = aiView(sample);
    expect(v.replaced.length + v.untouched.length).toBe(sample.entries.length);
    expect(v.replaced.length).toBeGreaterThan(0);
    expect(v.untouched.length).toBeGreaterThan(0);
    const times = v.replaced.map((r) => Date.parse(r.entry.at));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });
  it("picks the newest line whose own text had a swap as the example, named by its first swap", () => {
    const v = aiView(sample);
    expect(v.example?.entry.line).toContain("Migs");
    expect(v.example?.what).toBe("Migs");
    expect(v.example?.after.map((p) => p.text).join("")).not.toContain("Migs");
  });
  it("names the place without its preposition", () => {
    const only = {
      ...sample,
      entries: sample.entries.filter((e) => /EDSA/.test(e.line ?? "")),
    };
    expect(aiView(only).example?.what).toBe("EDSA");
  });
  it("does not use a swap in the title alone as the example", () => {
    const quiet = {
      ...sample,
      entries: sample.entries.filter(
        (e) => swapped(e.line ?? "") === (e.line ?? ""),
      ),
    };
    const v = aiView(quiet);
    expect(v.replaced.length).toBeGreaterThan(0);
    expect(v.example).toBeNull();
  });
  it("lists a removed check-in as not sent, and leaves it out of the rest", () => {
    const id = aiView(sample).example!.entry.eventId;
    const v = aiView(removeEntry(sample, id));
    expect(v.notSent.map((e) => e.eventId)).toEqual([id]);
    expect(
      [...v.replaced, ...v.untouched].some((r) => r.entry.eventId === id),
    ).toBe(false);
    expect(v.example?.entry.eventId).not.toBe(id);
  });
  it("handles nothing to send", () => {
    expect(aiView({ ...sample, entries: [] })).toMatchObject({
      replaced: [],
      untouched: [],
      notSent: [],
      example: null,
    });
  });
});
