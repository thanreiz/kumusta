import { describe, expect, test } from "vitest";
import { approve } from "@/lib/notes";
import { deleteScore, latestScores, phqDue, saveScore, total } from "@/lib/phq";
import { initialState } from "@/lib/state";

const base = initialState(); // Sun Dec 27; the last seed answers are from Dec 20

describe("PHQ", () => {
  test("weekly for PHQ-2, every two weeks for PHQ-9, never daily", () => {
    expect(phqDue(base)).toBe(true);
    expect(phqDue(saveScore(base, [1, 1]))).toBe(false);
    expect(phqDue({ ...base, phqForm: 9 })).toBe(false);
    expect(phqDue({ ...base, phqSnoozedAt: base.now })).toBe(false);
  });

  test("rejects a wrong number of answers or values", () => {
    for (const bad of [[1], [1, 4], [1, 1.5], [1, -1]]) expect(saveScore(base, bad)).toBe(base);
  });

  test("item 9 starts the safety flow, and higher answers alert the clinic", () => {
    const nine = { ...base, phqForm: 9 as const };
    const answers = (x: number) => [0, 0, 0, 0, 0, 0, 0, 0, x];
    expect(saveScore(nine, answers(0)).crisis).toBeNull();
    expect(saveScore(nine, answers(1)).crisis?.tier).toBe("risky");
    expect(saveScore(nine, answers(1)).alerts).toHaveLength(0);
    expect(saveScore(nine, answers(2)).alerts).toHaveLength(1);
  });

  test("two answer sets at the same demo time stay separate", () => {
    const twice = saveScore(saveScore(base, [1, 1]), [2, 2]);
    expect(deleteScore(twice, twice.scores.at(-1)!.id).scores).toHaveLength(3);
    expect(latestScores(twice.scores).map(total)).toEqual([4, 2]);
  });

  test("approval carries the latest and previous totals, and deleting withdraws it", () => {
    const s = saveScore(base, [3, 1]);
    const approved = approve(s, []);
    expect(approved.approval?.scores.map((x) => x.total)).toEqual([4, 3]);
    expect(deleteScore(approved, approved.scores.at(-1)!.id).approval).toBeNull();
    expect(latestScores(deleteScore(s, s.scores.at(-1)!.id).scores).map(total)).toEqual([3, 2]);
  });
});
