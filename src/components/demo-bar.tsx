"use client";

import Link from "next/link";
import { restartDemo } from "@/lib/care";
import { askableEvents } from "@/lib/checkin";
import { update, useAppState } from "@/lib/store";
import { atHour, dayKey, formatWhen } from "@/lib/time";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";

/** Demo-only controls: move the clock and start over. */
export function DemoBar() {
  const state = useAppState();
  if (!state) return null;
  const jump = (now: string) => update((s) => ({ ...s, now }));
  const askable = askableEvents(state);
  return (
    <details className="no-print mx-auto mb-2 w-full max-w-xl px-4">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted">
        <Icon name="clock" className="size-5" />
        Demo clock: {formatWhen(state.now)}
      </summary>
      <div className="flex flex-col gap-2 rounded-card bg-card p-3">
        <label className="text-sm" htmlFor="jump">
          Jump to the end of an event
        </label>
        <select
          id="jump"
          className={fieldClass}
          value=""
          onChange={(e) => e.target.value && jump(e.target.value)}
        >
          <option value="">{askable.length ? "Choose an event" : "No event left to ask about"}</option>
          {askable.map((e) => (
            <option key={e.id} value={e.end}>
              {formatWhen(e.end)}: {e.title}
            </option>
          ))}
        </select>
        <Button variant="secondary" className="bg-surface!" onClick={() => jump(atHour(dayKey(state.now), 20))}>
          Set to 8 PM (end of day)
        </Button>
        <Button variant="secondary" className="bg-surface!" onClick={restartDemo}>
          <Icon name="undo" className="size-5" />
          Reset the demo
        </Button>
        <Link href="/demo" className="inline-flex min-h-11 items-center text-sm text-muted underline">
          Demo walkthrough
        </Link>
      </div>
    </details>
  );
}
