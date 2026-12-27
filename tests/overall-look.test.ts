import { describe, expect, it } from "vitest";
import { addLine, saveCheckin } from "@/lib/checkin";
import { events } from "@/lib/events";
import { differing } from "@/lib/mismatch";
import { initialState } from "@/lib/state";

// specs/overall-look.md, items 3, 4 and 8
const dinner = events.find((e) => e.title === "Dinner")!;
const saved = () => saveCheckin({ ...initialState(), entries: [] }, dinner.id, "okay");

describe("a line written after the tap", () => {
  it("is saved with the check-in and keeps its tap and time", () => {
    const before = saved();
    const [entry] = addLine({ ...before, now: "2026-12-27T21:00:00+08:00" }, dinner.id, "  Just tired.  ").entries;
    expect(entry).toEqual({ ...before.entries[0], line: "Just tired." });
    expect(addLine(before, dinner.id, "a".repeat(400)).entries[0].line).toHaveLength(280);
  });
  it("can be emptied again", () => {
    expect(addLine(addLine(saved(), dinner.id, "Tired."), dinner.id, " ").entries[0]).not.toHaveProperty("line");
  });
  it("takes back an earlier approval", () => {
    const approval = { at: dinner.end, entries: [], starters: [], scores: [], topicId: null, removedCount: 0, about: "" };
    expect(addLine({ ...saved(), approval }, dinner.id, "Tired.").approval).toBeNull();
  });
  it("goes through the safety check", () => {
    const serious = addLine(saved(), dinner.id, "I want to kill myself");
    expect(serious.crisis).toEqual({ tier: "serious", eventId: dinner.id });
    expect(serious.alerts).toHaveLength(1);
    expect(addLine(saved(), dinner.id, "hindi ko na kaya").crisis?.tier).toBe("risky");
  });
  it("needs a saved check-in, but its words are still checked", () => {
    const none = { ...initialState(), entries: [] };
    expect(addLine(none, dinner.id, "Tired.")).toEqual(none);
    expect(addLine(none, dinner.id, "I want to kill myself").crisis?.tier).toBe("serious");
  });
});

describe("the words that differ from the tap", () => {
  const parts = (tap: "good" | "okay" | "hard", line: string) => differing({ tap, line }).filter((p) => p.differs).map((p) => p.text);
  it("is only the sentence that sounds heavy", () => {
    expect(parts("okay", "It was fine. I'm really tired.")).toEqual(["I'm really tired."]);
    expect(parts("okay", "It was fine. I’m really tired")).toEqual(["I’m really tired"]);
  });
  it("is nothing after a hard tap or plain words", () => {
    expect(parts("hard", "I'm really tired.")).toEqual([]);
    expect(parts("good", "So nice.")).toEqual([]);
  });
  it("never loses a character", () => {
    for (const line of ["", "...", "One. Two! Three?", "It was fine.\nTired  ", "no end"]) expect(differing({ tap: "okay", line }).map((p) => p.text).join("")).toBe(line);
  });
  it("marks nothing when no sentence sounds heavy by itself", () => {
    expect(parts("okay", "I barely. Slept")).toEqual([]);
  });
});
