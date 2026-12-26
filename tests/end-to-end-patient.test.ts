import { describe, expect, test } from "vitest";
import { askableEvents, closeAnytime, duePrompt, newAnytimeId, pickSkipped, revisited, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime } from "@/lib/events";
import { patterns } from "@/lib/learned";
import { approve, editLine, removeEntry, sendStatus, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { initialState, parseState } from "@/lib/state";

const base = initialState(); // Sun Dec 27, 7:45 PM
const eight = "2026-12-27T20:00:00+08:00";

describe("check in anyway", () => {
  test("is an ordinary entry, as often as wanted at the same demo time", () => {
    const first = newAnytimeId(base);
    const one = saveCheckin(base, first, "good");
    const second = newAnytimeId(one);
    const two = saveCheckin(one, second, "hard", "Long day.");
    expect(isAnytime(first) && isAnytime(second)).toBe(true);
    expect(second).not.toBe(first);
    expect(two.entries).toHaveLength(base.entries.length + 2);
    expect(toShared(shareable(two)).find((e) => e.id === second)).toMatchObject({ title: "Quick check-in", line: "Long day." });
  });

  test("a risky line is read, saved or closed", () => {
    const id = newAnytimeId(base);
    expect(saveCheckin(base, id, "okay", "gusto ko nang mamatay").crisis?.tier).toBe("risky");
    const closed = closeAnytime(base, id, "gusto ko na magpakamatay");
    expect(closed.entries).toEqual(base.entries);
    expect(closed.skipped).toEqual([]);
    expect(closed.alerts).toHaveLength(1);
    expect(closeAnytime(base, id, "")).toEqual(base);
  });

  test("never becomes something Ana felt lighter after", () => {
    const only = shareable(base).reduce((s, e) => removeEntry(s, e.eventId), base);
    const s = saveCheckin(only, newAnytimeId(only), "good");
    expect(patterns(s).map((p) => p.id)).not.toContain("good");
  });
});

describe("notes", () => {
  test("Edit can change the mood, and takes the approval back", () => {
    const id = base.entries[0].eventId;
    const s = editLine(approve(base, []), id, "Better now.", "good");
    expect(s.entries.find((e) => e.eventId === id)).toMatchObject({ tap: "good", line: "Better now." });
    expect(s.approval).toBeNull();
    expect(editLine(base, id, "x").entries.find((e) => e.eventId === id)?.tap).toBe("hard");
  });

  test("says not sent, sent, taken back, or not taken back yet", () => {
    const sent = approve(base, []);
    const back = editLine(sent, base.entries[0].eventId, "New words.");
    expect(sendStatus(base, false)).toBe("unsent");
    expect(sendStatus(sent, false)).toBe("sent");
    expect(sendStatus(sent, true)).toBe("sending");
    expect(sendStatus(back, false)).toBe("back");
    expect(sendStatus(back, true)).toBe("taking-back");
    expect(sendStatus(base, true)).toBe("unsent");
    expect(parseState(JSON.stringify(back)).everSent).toBe(true);
    // Saved by the version before this one, which had no such field.
    const old = (approval: unknown) => parseState(JSON.stringify({ ...initialState(), everSent: undefined, approval }));
    expect(old({}).everSent).toBe(true);
    expect(old(null).everSent).toBe(false);
  });
});

describe("end-of-day pick", () => {
  const skipped = { ...skipEvent(base, "e17"), now: eight };

  test("stays after a reload until answered or skipped again", () => {
    const s = parseState(JSON.stringify(pickSkipped(skipped, "e17")));
    expect(revisited(s)?.id).toBe("e17");
    expect(revisited(saveCheckin(s, "e17", "okay"))).toBeNull();
    expect(revisited(skipEvent(s, "e17"))).toBeNull();
  });

  test("is dropped when the demo day changes", () => {
    const s = pickSkipped(skipped, "e17");
    expect(revisited({ ...s, now: "2026-12-28T09:00:00+08:00" })).toBeNull();
    expect(revisited({ ...s, now: "2026-12-27T12:00:00+08:00" })).toBeNull();
  });
});

describe("demo clock", () => {
  test("lists only events that would ask about themselves", () => {
    const list = askableEvents(base);
    expect(list.length).toBeGreaterThan(0);
    for (const e of list) expect(duePrompt({ ...base, now: e.end })?.id).toBe(e.id);
    expect(list.map((e) => e.id)).not.toContain("e02");
    expect(askableEvents(saveCheckin(base, "e17", "okay")).map((e) => e.id)).not.toContain("e17");
  });
});
