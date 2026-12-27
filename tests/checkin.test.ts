import { describe, expect, it } from "vitest";
import { duePrompt, nextEvent, openEvents, pickEvent, promptText, revisited, saveCheckin, skipEvent } from "@/lib/checkin";
import { events } from "@/lib/events";
import { initialState } from "@/lib/state";

const dinner = events.find((e) => e.title === "Dinner")!;
const fresh = () => ({ ...initialState(), entries: [] });

describe("check-in", () => {
  it("events hold only time and title", () => {
    expect(Object.keys(events[0]).sort()).toEqual(["end", "id", "start", "title"]);
  });
  it("prompts for the latest ended event, by name", () => {
    expect(duePrompt(fresh())?.id).toBe(dinner.id);
    expect(promptText(dinner)).toBe("How was your dinner?");
  });
  it("never prompts before an event ends", () => {
    const s = { ...fresh(), now: dinner.start };
    expect(duePrompt(s)?.id).not.toBe(dinner.id);
  });
  it("does not pile up old events", () => {
    const s = { ...fresh(), now: "2027-01-05T12:00:00+08:00" };
    expect(duePrompt(s)).toBeNull();
  });
  it("saves one tap, trimming and capping the line at 280", () => {
    const s = saveCheckin(fresh(), dinner.id, "okay", `  ${"a".repeat(400)}  `);
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0].line).toHaveLength(280);
    expect(duePrompt(s)?.id).not.toBe(dinner.id);
    expect(saveCheckin(fresh(), dinner.id, "good", "   ").entries[0].line).toBeUndefined();
  });
  it("replaces rather than duplicates an answer for the same event", () => {
    const s = saveCheckin(saveCheckin(fresh(), dinner.id, "good"), dinner.id, "hard");
    expect(s.entries.map((e) => e.tap)).toEqual(["hard"]);
  });
  it("ignores unknown events and events that have not ended", () => {
    expect(saveCheckin(fresh(), "nope", "good").entries).toHaveLength(0);
    expect(saveCheckin({ ...fresh(), now: dinner.start }, dinner.id, "good").entries).toHaveLength(0);
  });
  it("X skips the event", () => {
    const s = skipEvent(fresh(), dinner.id);
    expect(s.entries).toHaveLength(0);
    expect(duePrompt(s)?.id).not.toBe(dinner.id);
  });
  it("knows the next event for the empty state", () => {
    expect(nextEvent(fresh())?.title).toBe("Commute to work");
  });
  it("asks one thing, and the rest of the day waits in a list", () => {
    const s = initialState();
    expect(openEvents(s).map((e) => e.title)).toEqual(["Dinner", "Sunday mass"]);
    for (const after of [saveCheckin(s, dinner.id, "okay"), skipEvent(s, dinner.id)]) {
      expect(duePrompt(after)).toBeNull();
      expect(openEvents(after).map((e) => e.title)).toEqual(["Sunday mass"]);
      const picked = pickEvent(after, "e16");
      expect(revisited(picked)?.id).toBe("e16");
      expect(openEvents(saveCheckin(picked, "e16", "good"))).toEqual([]);
    }
  });
  it("asks again after something later in the day", () => {
    const s = saveCheckin({ ...fresh(), now: "2026-12-27T12:00:00+08:00" }, "e16", "good");
    expect(duePrompt(s)?.id).not.toBe("e16");
    expect(duePrompt({ ...s, now: dinner.end })?.id).toBe(dinner.id);
  });
  it("last night can still be picked in the morning, and is gone after a day", () => {
    const s = { ...pickEvent(fresh(), dinner.id), now: "2026-12-28T09:45:00+08:00" };
    expect(duePrompt(s)?.title).toBe("Team standup");
    expect(openEvents(s).map((e) => e.id)).toContain(dinner.id);
    expect(revisited(s)?.id).toBe(dinner.id);
    expect(revisited({ ...s, now: "2026-12-28T20:00:00+08:00" })).toBeNull();
  });
});
