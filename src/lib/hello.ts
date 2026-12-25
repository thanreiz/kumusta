import type { AppState } from "./state";
import { dayKey } from "./time";

const DAY = 24 * 60 * 60 * 1000;

const lastCheckin = (s: AppState) => s.entries.reduce<string | null>((last, e) => (!last || Date.parse(e.at) > Date.parse(last) ? e.at : last), null);

/** Only if the patient asked for it, after two quiet days (Manila), once per quiet spell. */
export function showHello(s: AppState) {
  const last = lastCheckin(s);
  return s.quiet === "hello" && last !== null && s.greetedFor !== last && Date.parse(dayKey(s.now)) - Date.parse(dayKey(last)) >= 2 * DAY;
}

export const acknowledgeHello = (s: AppState): AppState => ({ ...s, greetedFor: lastCheckin(s) });
