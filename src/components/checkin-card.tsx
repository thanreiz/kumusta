"use client";

import { useState } from "react";
import { MAX_LINE, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import type { CalEvent } from "@/lib/events";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { formatWhen } from "@/lib/time";
import { Icon, MoodFace, eventIcon } from "./art";
import { Button } from "./ui";

const answers: { tap: Tap; label: string }[] = [
  { tap: "good", label: "Good" },
  { tap: "okay", label: "Okay" },
  { tap: "hard", label: "Hard" },
];

/** `onDone(null)` means an answer was saved; a text is the short line to show instead. */
export function CheckinCard({ event, onDone }: { event: CalEvent; onDone: (message: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState("");

  return (
    <section aria-label="Check-in" className="relative flex flex-col items-center gap-3 rounded-card bg-surface p-4 text-center shadow-soft">
      <button
        type="button"
        aria-label="Skip this check-in"
        className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-btn text-muted hover:bg-bg"
        onClick={() => {
          update((s) => skipEvent(s, event.id, line));
          onDone("Okay, skipped.");
        }}
      >
        <Icon name="close" className="size-5" />
      </button>
      <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
        <Icon name={eventIcon(event.title)} className="size-8" />
      </span>
      {/* A long word at large text breaks rather than leaving the card. */}
      <div className="w-full wrap-anywhere">
        <p className="text-xs text-muted">{formatWhen(event.end)}</p>
        <h2 className="text-2xl font-bold">{promptText(event)}</h2>
      </div>
      <div className="flex w-full flex-wrap gap-3">
        {answers.map((a) => (
          <button
            key={a.tap}
            type="button"
            className="flex grow basis-[4.5rem] flex-col items-center gap-2 rounded-card border-2 border-line py-3 text-lg font-semibold hover:border-accent hover:bg-accent-soft"
            onClick={() => {
              update((s) => saveCheckin(s, event.id, a.tap, line));
              onDone(null);
            }}
          >
            <MoodFace tap={a.tap} className="size-16" />
            {a.label}
          </button>
        ))}
      </div>
      {open ? (
        <div className="w-full text-left">
          <label htmlFor="line" className="text-sm">
            One line, if you like. Tap an answer above to save.
          </label>
          <textarea
            id="line"
            autoFocus
            rows={3}
            maxLength={MAX_LINE}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            className="mt-1 w-full rounded-btn border border-field bg-surface p-2 text-base"
          />
          <p className="text-right text-xs text-muted">
            {line.length}/{MAX_LINE}
          </p>
        </div>
      ) : (
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-btn bg-accent-soft px-5 font-semibold text-accent-strong" onClick={() => setOpen(true)}>
          <Icon name="pencil" className="size-5" />
          Add a line
        </button>
      )}
      <Button
        variant="quiet"
        onClick={() => {
          update((s) => muteEvent(s, event.id, line));
          onDone("Okay, I won't bring this up again. You can undo it in My notes.");
        }}
      >
        Don&apos;t bring this up again
      </Button>
    </section>
  );
}
