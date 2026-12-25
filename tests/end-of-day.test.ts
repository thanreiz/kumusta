import { describe, expect, test } from "vitest";
import { duePrompt, endOfDay, markAsked, nextEvent, skipEvent } from "@/lib/checkin";
import { approve, shareable } from "@/lib/notes";
import { initialState } from "@/lib/state";
import { isMuted, muteEvent, unmute } from "@/lib/topics";

const base = initialState(); // Sun Dec 27, 7:45 PM
const eight = "2026-12-27T20:00:00+08:00";
const skipped = skipEvent(base, "e17");

describe("end of day", () => {
  test("nothing before 8 PM, or with nothing skipped", () => {
    expect(endOfDay(skipped)).toEqual([]);
    expect(endOfDay({ ...base, now: eight })).toEqual([]);
  });

  test("from 8 PM lists what was skipped that day, until asked", () => {
    const s = { ...skipped, now: eight };
    expect(endOfDay(s).map((e) => e.id)).toEqual(["e17"]);
    expect(endOfDay(markAsked(s))).toEqual([]);
  });

  test("not the next day", () => {
    expect(endOfDay({ ...skipped, now: "2026-12-28T20:00:00+08:00" })).toEqual([]);
  });

  test("skipping again still reads what was typed", () => {
    const s = skipEvent(skipped, "e17", "gusto ko nang mamatay");
    expect(s.crisis?.tier).toBe("risky");
  });
});

describe("don't bring this up again", () => {
  test("muted events are not prompted, listed as next, or asked at end of day", () => {
    const s = muteEvent(base, "e17");
    expect(isMuted(s, "e17")).toBe(true);
    expect(duePrompt(s)?.id).not.toBe("e17");
    expect(endOfDay({ ...skipEvent(s, "e17"), now: eight })).toEqual([]);
    const muted = muteEvent({ ...base, now: "2026-12-28T06:00:00+08:00" }, "e18");
    expect(nextEvent(muted)?.id).not.toBe("e18");
  });

  test("their check-ins are not shared, and it can be undone", () => {
    const id = shareable(base)[0].eventId;
    const approved = approve(base, []);
    const s = muteEvent({ ...approved, topicId: id }, id);
    expect(s.approval).toBeNull();
    expect(s.topicId).toBeNull();
    expect(shareable(s).map((e) => e.eventId)).not.toContain(id);
    expect(shareable(unmute(s, s.muted[0])).map((e) => e.eventId)).toContain(id);
  });

  test("muting never hides a risk", () => {
    expect(muteEvent(base, "e17", "gusto ko na magpakamatay").alerts).toHaveLength(1);
  });
});
