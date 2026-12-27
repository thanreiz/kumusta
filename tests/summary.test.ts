import { describe, expect, it } from "vitest";
import type { Shared } from "@/lib/payload";
import { summarize } from "@/lib/summary";

let n = 0;
const entry = (tap: Shared["tap"], title: string, line = ""): Shared => ({ id: `t${++n}`, tap, title, line, at: new Date(Date.UTC(2026, 11, 1 + n)).toISOString() });
const text = (l: { before: string; strong: string; after: string }) => l.before + l.strong + l.after;

describe("the doctor's summary", () => {
  it("counts the hard ones, and names the two newest", () => {
    const entries = [entry("hard", "Commute home"), entry("hard", "Report"), entry("good", "Coffee"), entry("hard", "Lunch"), entry("hard", "Dinner")];
    const s = summarize(entries);
    expect(s.title).toBe("4 of 5 check-ins felt hard");
    expect(s.lines.map(text)).toEqual(["Hard: Dinner, Lunch and 2 more"]);
    expect(s.lines[0].entries.map((e) => e.title)).toEqual(["Dinner", "Lunch", "Report", "Commute home"]);
  });

  it("names an event once, and still counts every check-in", () => {
    const s = summarize([entry("hard", "Report"), entry("hard", "Commute home"), entry("hard", "Commute home")]);
    expect(text(s.lines[0])).toBe("Hard: Commute home, Report and 1 more");
    expect(s.lines[0].entries).toHaveLength(3);
  });

  it("says when the tap and the words differ, and what came up", () => {
    const s = summarize([entry("okay", "Party", "It was fine. I barely slept."), entry("good", "Home", "All good. I was alone again."), entry("okay", "Call")]);
    expect(s.title).toBe("No check-in was tapped “hard”");
    expect(s.lines.map(text)).toEqual(["2 times the tap and the words differ", "What came up: sleep, being alone"]);
    expect(s.lines[0].entries.map((e) => e.title)).toEqual(["Home", "Party"]);
    expect(s.lines[1].entries).toHaveLength(2);
  });

  it("speaks of one", () => {
    const s = summarize([entry("okay", "Party", "I am tired.")]);
    expect(text(s.lines[0])).toBe("Once the tap and the words differ");
    expect(summarize([entry("hard", "Party")]).title).toBe("1 check-in, and it felt hard");
  });

  it("has nothing to count without check-ins", () => {
    expect(summarize([])).toEqual({ title: "No check-ins shared", lines: [] });
  });
});
