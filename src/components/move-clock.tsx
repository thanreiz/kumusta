"use client";

import { useRouter } from "next/navigation";
import { askableEvents, nextQuietDay } from "@/lib/checkin";
import { update, useAppState } from "@/lib/store";
import { atHour, dayKey, formatWhen } from "@/lib/time";
import { Button, fieldClass } from "./ui";

/** Moves the clock, then goes to the check-in to see what is asked then. Only on How it works, never on a patient screen. */
export function MoveClock() {
  const state = useAppState();
  const router = useRouter();
  if (!state?.consentAt) return null;
  const jump = (now: string) => {
    update((s) => ({ ...s, now }));
    router.push("/");
  };
  const askable = askableEvents(state);
  return (
    <section className="rounded-card bg-card p-5">
      <h2 className="text-lg">Try another time of day</h2>
      <p className="mt-1 text-muted">Now it is {formatWhen(state.now)} for Ana.</p>
      <div className="mt-3 grid gap-3 wide:grid-cols-2 wide:items-end">
        <div>
          <label className="text-sm" htmlFor="jump">
            Jump to the end of an event
          </label>
          <select id="jump" className={`mt-1 ${fieldClass}`} value="" onChange={(e) => e.target.value && jump(e.target.value)}>
            <option value="">{askable.length ? "Choose an event" : "No event left to ask about"}</option>
            {askable.map((e) => (
              <option key={e.id} value={e.end}>
                {formatWhen(e.end)}: {e.title}
              </option>
            ))}
          </select>
        </div>
        <Button variant="secondary" onClick={() => jump(atHour(dayKey(state.now), 20))}>
          Set to 8 PM (end of day)
        </Button>
        <Button variant="secondary" className="wide:col-span-2" onClick={() => jump(nextQuietDay(state))}>
          Go to an evening with nothing planned
        </Button>
      </div>
    </section>
  );
}
