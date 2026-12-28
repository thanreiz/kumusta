import checkins from "../../data/checkins.json";
import type { Shared } from "./payload";
import type { Starter } from "./starters";
import consult from "../../data/consult.json";
import phq from "../../data/phq.json";
import type { Form, Score, Total } from "./phq";

export type Tap = "good" | "okay" | "hard";

export type Entry = {
  eventId: string;
  tap: Tap;
  line?: string;
  at: string;
};

export type Log = { at: string; eventId: string };

export type Approval = { at: string; entries: Shared[]; starters: Starter[]; scores: Total[]; topicId: string | null; removedCount: number; about: string };

export type AppState = {
  v: 1;
  now: string;
  consentAt: string | null;
  entries: Entry[];
  skipped: string[];
  asked: string[];
  muted: string[];
  crisis: { tier: "risky" | "serious"; eventId: string } | null;
  /** The safety screen was answered once. The hotline stays in view from then on, also after a reload. */
  heard: boolean;
  alerts: Log[];
  requests: Log[];
  removed: string[];
  topicId: string | null;
  approval: Approval | null;
  /** Something was approved once, so a missing approval means it was taken back. */
  everSent: boolean;
  /** The skipped event picked from the end-of-day card, until it is answered. */
  revisit: string | null;
  /** What to do when the patient is quiet. null: not asked yet. */
  quiet: "nothing" | "hello" | null;
  /** What the patient wants the doctor to know first, in their own words. null: not asked yet, "": skipped. */
  about: string | null;
  /** The last check-in time that a gentle hello was already shown for. */
  greetedFor: string | null;
  phqForm: Form;
  phqSnoozedAt: string | null;
  scores: Score[];
  /** Patient changes to learned patterns: new text, or null when forgotten. */
  learned: Record<string, string | null>;
};

export function initialState(): AppState {
  return {
    v: 1,
    now: consult.demoNow,
    consentAt: null,
    entries: checkins as Entry[],
    skipped: [],
    asked: [],
    muted: [],
    crisis: null,
    heard: false,
    alerts: [],
    requests: [],
    removed: [],
    topicId: null,
    approval: null,
    everSent: false,
    revisit: null,
    quiet: null,
    about: null,
    greetedFor: null,
    phqForm: 2,
    phqSnoozedAt: null,
    scores: phq as Score[],
    learned: {},
  };
}

export function parseState(raw: string | null): AppState {
  if (!raw) return initialState();
  try {
    const data = JSON.parse(raw);
    if (data?.v !== 1 || !Array.isArray(data.entries)) return initialState();
    // Saved before `everSent` existed: an approval in place was sent.
    return { ...initialState(), everSent: Boolean(data.approval), ...data };
  } catch {
    return initialState();
  }
}

export function acceptConsent(s: AppState): AppState {
  return { ...s, consentAt: s.now };
}
