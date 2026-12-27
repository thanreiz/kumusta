import { describe, expect, it } from "vitest";
import { shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { askYou, makeStarters } from "@/lib/starters";
import { initialState } from "@/lib/state";

// specs/my-notes.md
const shared = toShared(shareable(initialState()));

describe("questions written to Ana", () => {
  it("match the starters one to one, and speak to her", () => {
    for (const topic of [null, "e14", "e15"]) {
      const starters = makeStarters(shared, topic);
      const asked = askYou(starters, shared, topic);
      expect(asked).toHaveLength(3);
      asked.forEach((q, i) => {
        expect(q.question).toMatch(/\byou|\byour|\bit|\bthere/i);
        expect(q.question).toMatch(/\?$/);
        expect(q.question).not.toMatch(/\bthey|\btheir|\bthem|patient/i);
        if (q.id) expect(starters[i].sourceIds).toContain(q.id);
      });
    }
  });
  it("start with the starred note", () => {
    expect(askYou(makeStarters(shared, "e14"), shared, "e14")[0]).toEqual({ question: "What do you want to say about this?", id: "e14" });
  });
  it("never reword a draft the AI rewrote", () => {
    const starters = makeStarters(shared, null).map((s, i) => (i ? s : { ...s, text: "Rewritten starter." }));
    expect(askYou(starters, shared, null)).toEqual(starters.map((s) => ({ question: s.text, id: null })));
  });
  it("leave the starters themselves as they were", () => {
    for (const s of makeStarters(shared, "e14")) expect(Object.keys(s).sort()).toEqual(["sourceIds", "text"]);
  });
});
