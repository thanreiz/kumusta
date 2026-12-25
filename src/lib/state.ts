import checkins from "../../data/checkins.json";
import consult from "../../data/consult.json";

export type Tap = "good" | "okay" | "hard";

export type Entry = {
  eventId: string;
  tap: Tap;
  line?: string;
  at: string;
};

export type AppState = {
  v: 1;
  now: string;
  consentAt: string | null;
  entries: Entry[];
  skipped: string[];
};

export function initialState(): AppState {
  return {
    v: 1,
    now: consult.demoNow,
    consentAt: null,
    entries: checkins as Entry[],
    skipped: [],
  };
}

export function parseState(raw: string | null): AppState {
  if (!raw) return initialState();
  try {
    const data = JSON.parse(raw);
    if (data?.v !== 1 || !Array.isArray(data.entries)) return initialState();
    return { ...initialState(), ...data };
  } catch {
    return initialState();
  }
}

export function acceptConsent(s: AppState): AppState {
  return { ...s, consentAt: s.now };
}
