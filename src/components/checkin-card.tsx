"use client";

import { useState } from "react";
import { MAX_LINE, closeAnytime, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime, type CalEvent } from "@/lib/events";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { formatWhen } from "@/lib/time";
import { StarFace } from "./art";
import { Heading } from "./focus";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";
import { words } from "./week-strip";

const taps: Tap[] = ["good", "okay", "hard"];

type Props = { event: CalEvent; onSaved: (tap: Tap) => void; onSkipped: (message: string) => void };

/**
 * One question and three lanterns. The lanterns are the action, so there is no main button.
 * A check-in the patient started has no event: it can only be answered or closed.
 */
export function CheckinCard({ event, onSaved, onSkipped }: Props) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState("");
  const anytime = isAnytime(event.id);
  const question = anytime ? "How are you right now?" : promptText(event);
  const size = open ? "text-lg px-8" : question.length > 40 ? "text-xl px-8 wide:text-2xl" : "text-3xl px-3 wide:text-4xl";

  return (
    <section aria-label="Check-in" data-writing={open || undefined} className="relative flex flex-col items-center gap-2 text-center">
      <button
        type="button"
        aria-label={anytime ? "Close" : "Skip this check-in"}
        className="absolute -top-3 right-0 flex size-11 items-center justify-center rounded-btn text-muted hover:bg-accent-soft hover:text-ink"
        onClick={() => {
          update((s) => (anytime ? closeAnytime : skipEvent)(s, event.id, line));
          onSkipped(anytime ? "" : "Okay, skipped.");
        }}
      >
        <Icon name="close" className="size-5.5" />
      </button>
      {/* A long word at large text breaks rather than leaving the page. */}
      <div className="w-full wrap-anywhere">
        <p className="px-10 text-sm text-muted">{formatWhen(event.end)}</p>
        {anytime ? (
          <Heading as="h2" className={`mt-2 ${size} ${open ? "mb-1" : "mb-3"}`}>
            {question}
          </Heading>
        ) : (
          <h2 className={`mt-2 ${size} ${open ? "mb-1" : "mb-3"}`}>{question}</h2>
        )}
      </div>
      {open ? (
        <div className="w-full text-left">
          <label htmlFor="line" className="text-sm">
            One line, if you like. Then tap an answer to save it.
          </label>
          <textarea id="line" autoFocus rows={3} maxLength={MAX_LINE} value={line} onChange={(e) => setLine(e.target.value)} className={`mt-2 resize-none ${fieldClass}`} />
          <p className="mt-1 text-right text-sm text-muted">
            {line.length}/{MAX_LINE}
          </p>
        </div>
      ) : null}
      <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-3">
        {taps.map((tap) => (
          <button
            key={tap}
            type="button"
            className="flex flex-col items-center gap-1 rounded-card pb-2 font-heading text-lg leading-tight font-extrabold transition-transform duration-250 ease-out hover:-translate-y-1 active:scale-96 wide:text-xl"
            onClick={() => {
              update((s) => saveCheckin(s, event.id, tap, line));
              onSaved(tap);
            }}
          >
            <StarFace tap={tap} className={`w-full ${open ? "max-w-20 wide:max-w-28" : "max-w-31 wide:max-w-40"}`} />
            {words[tap]}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {open ? null : (
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <Icon name="edit" className="size-5" />
            Add a line
          </Button>
        )}
        {anytime ? null : (
          <Button
            variant="quiet"
            className="px-2! text-sm"
            onClick={() => {
              update((s) => muteEvent(s, event.id, line));
              onSkipped("Okay, I won't bring this up again. You can undo it in My notes.");
            }}
          >
            <Icon name="mute" className="size-5" />
            Don&apos;t bring this up again
          </Button>
        )}
      </div>
    </section>
  );
}
