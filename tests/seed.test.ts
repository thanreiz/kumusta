import { describe, expect, it } from "vitest";
import calendar from "../data/calendar.json";
import checkins from "../data/checkins.json";
import consult from "../data/consult.json";

describe("seed data", () => {
  it("events hold only id, time and title", () => {
    for (const e of calendar) expect(Object.keys(e).sort()).toEqual(["end", "id", "start", "title"]);
  });
  it("covers about two weeks", () => {
    const days = new Set(calendar.map((e) => e.start.slice(0, 10)));
    expect(days.size).toBeGreaterThanOrEqual(12);
  });
  it("every check-in points at an event", () => {
    const ids = new Set(calendar.map((e) => e.id));
    for (const c of checkins) expect(ids.has(c.eventId)).toBe(true);
  });
  it("is marked synthetic and has a consult after the demo start", () => {
    expect(consult.synthetic).toBe(true);
    expect(Date.parse(consult.consultAt)).toBeGreaterThan(Date.parse(consult.demoNow));
  });
});
