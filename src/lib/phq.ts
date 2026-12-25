// PHQ-2 and PHQ-9, official English items (see data/RESEARCH.md). No severity labels anywhere.
import { raise } from "./safety";
import type { AppState } from "./state";

export type Form = 2 | 9;
export type Score = { id: string; at: string; form: Form; answers: number[] };
/** All the doctor gets: never the single answers. */
export type Total = { id: string; at: string; form: Form; total: number };

export const ITEMS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling or staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
  "Trouble concentrating on things, such as reading the newspaper or watching television",
  "Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual",
  "Thoughts that you would be better off dead or of hurting yourself in some way",
];
export const OPTIONS = ["Not at all", "Several days", "More than half the days", "Nearly every day"];

const DAY = 24 * 60 * 60 * 1000;
const newestFirst = (a: Score, b: Score) => Date.parse(b.at) - Date.parse(a.at);

export const total = (s: Score) => s.answers.reduce((sum, a) => sum + a, 0);

export function phqDue(s: AppState) {
  const period = (s.phqForm === 9 ? 14 : 7) * DAY;
  const last = Math.max(0, ...s.scores.map((x) => Date.parse(x.at)), s.phqSnoozedAt ? Date.parse(s.phqSnoozedAt) : 0);
  return Date.parse(s.now) - last >= period;
}

export function saveScore(s: AppState, answers: number[]): AppState {
  if (answers.length !== s.phqForm || !answers.every((a) => Number.isInteger(a) && a >= 0 && a <= 3)) return s;
  const next: AppState = { ...s, scores: [...s.scores, { id: crypto.randomUUID(), at: s.now, form: s.phqForm, answers }], approval: null };
  const item9 = answers[8] ?? 0;
  return raise(next, item9 >= 2 ? "serious" : item9 === 1 ? "risky" : "none", "phq");
}

export const deleteScore = (s: AppState, id: string): AppState => ({ ...s, scores: s.scores.filter((x) => x.id !== id), approval: null });

/** The latest answer set and the one before it that used the same form. */
export function latestScores(scores: Score[]): Score[] {
  const sorted = [...scores].reverse().sort(newestFirst); // same time: the later answer first
  return sorted.filter((x) => x.form === sorted[0].form).slice(0, 2);
}
