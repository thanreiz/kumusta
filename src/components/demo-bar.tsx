"use client";

import Link from "next/link";
import { events } from "@/lib/events";
import { initialState } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { leave } from "@/lib/sync";
import { atHour, dayKey, formatWhen } from "@/lib/time";
import { Button } from "./ui";

/** Demo-only controls: move the clock and start over. */
export function DemoBar() {
  const state = useAppState();
  if (!state) return null;
  const jump = (now: string) => update((s) => ({ ...s, now }));
  return (
    <details className="no-print mx-auto mb-6 w-full max-w-md px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm text-muted">
        Demo clock: {formatWhen(state.now)}
      </summary>
      <div className="flex flex-col gap-2 rounded-card border border-dashed border-line bg-surface p-3">
        <label className="text-sm" htmlFor="jump">
          Jump to the end of an event
        </label>
        <select
          id="jump"
          className="min-h-11 w-full rounded-btn border border-field bg-surface px-2 text-sm"
          value=""
          onChange={(e) => e.target.value && jump(e.target.value)}
        >
          <option value="">Choose an event</option>
          {events.map((e) => (
            <option key={e.id} value={e.end}>
              {formatWhen(e.end)}: {e.title}
            </option>
          ))}
        </select>
        <Button variant="secondary" onClick={() => jump(atHour(dayKey(state.now), 20))}>
          Set to 8 PM (end of day)
        </Button>
        <Button variant="secondary" onClick={() => {
            leave();
            update(() => initialState());
          }}
        >
          Reset the demo
        </Button>
        <Link href="/demo" className="inline-flex min-h-11 items-center text-sm text-muted underline">
          Demo walkthrough
        </Link>
      </div>
    </details>
  );
}
