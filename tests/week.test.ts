import { describe, expect, test } from "vitest";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { initialState, type AppState } from "@/lib/state";
import { weekOf } from "@/lib/week";

const s = initialState(); // Sunday, Dec 27, 7:45 PM

describe("week strip", () => {
  test("Monday to Sunday around the demo clock, blank when there was no check-in", () => {
    const week = weekOf(s);
    expect(week.map((d) => d.date)).toEqual([21, 22, 23, 24, 25, 26, 27]);
    expect(week.map((d) => d.tap)).toEqual(["okay", null, "good", "okay", "hard", "good", null]);
    expect(week.map((d) => d.today)).toEqual([false, false, false, false, false, false, true]);
    expect(week[0]).toMatchObject({ letter: "M", name: "Monday" });
  });

  test("the latest check-in of a day wins, by Manila date, whatever the saved order", () => {
    const entries: AppState["entries"] = [
      { eventId: "b", tap: "hard", at: "2026-12-22T15:30:00Z" }, // 11:30 PM on the 22nd in Manila
      { eventId: "a", tap: "good", at: "2026-12-22T09:00:00+08:00" },
      { eventId: "c", tap: "okay", at: "2026-12-22T16:30:00Z" }, // 12:30 AM on the 23rd in Manila
    ];
    expect(weekOf({ ...s, entries }).map((d) => d.tap)).toEqual([null, "hard", "okay", null, null, null, null]);
  });

  test("a Monday starts its own week, also across a year", () => {
    expect(weekOf({ ...s, now: "2026-12-28T00:05:00+08:00" }).map((d) => d.date)).toEqual([28, 29, 30, 31, 1, 2, 3]);
  });
});

describe("gentle hello", () => {
  const quiet: AppState = { ...s, quiet: "hello", now: "2026-12-28T09:00:00+08:00" }; // last check-in on the 26th
  test("only when chosen, and only after two quiet days", () => {
    expect(showHello(quiet)).toBe(true);
    expect(showHello({ ...quiet, quiet: "nothing" })).toBe(false);
    expect(showHello({ ...quiet, quiet: null })).toBe(false);
    expect(showHello({ ...quiet, now: "2026-12-27T23:59:00+08:00" })).toBe(false);
    expect(showHello({ ...quiet, entries: [] })).toBe(false);
  });

  test("once per quiet spell", () => {
    const seen = acknowledgeHello(quiet);
    expect(showHello(seen)).toBe(false);
    expect(showHello({ ...seen, now: "2027-01-05T09:00:00+08:00" })).toBe(false);
    const back: AppState = { ...seen, entries: [...seen.entries, { eventId: "e18", tap: "okay", at: "2026-12-28T10:00:00+08:00" }] };
    expect(showHello({ ...back, now: "2026-12-31T09:00:00+08:00" })).toBe(true);
  });
});
