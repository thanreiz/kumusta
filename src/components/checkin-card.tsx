"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAX_LINE, addLine, closeAnytime, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime, isDay, type CalEvent } from "@/lib/events";
import { followUp } from "@/lib/follow-ups";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { Band } from "./art";
import { FaceChoice, faceGrid } from "./face-choice";
import { Heading } from "./focus";
import { Icon } from "./icon";
import { words } from "./week-strip";
import { WriteField } from "./write-field";

const taps: Tap[] = ["good", "okay", "hard"];
const ready = "inline-flex min-h-11 items-center rounded-btn bg-surface px-4 py-2 text-[0.9375rem] shadow-soft";
const ownWords = "inline-flex min-h-11 items-center gap-1.5 rounded-btn border border-accent px-4 py-2 text-[0.9375rem] font-semibold text-accent";
const textButton = "inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-field text-sm hover:underline hover:underline-offset-4";
const onGreen = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border border-on-deep-muted px-3.5 text-sm font-semibold text-on-deep transition duration-200 ease-out hover:bg-deep-raised";

/** The dark green part at the top of the check-in. The header above it has the same colour. */
export function Green({ greeting, className = "pb-7", row = "flex-wrap items-center gap-x-2", children }: { greeting: string; className?: string; row?: string; children?: ReactNode }) {
  return (
    <Band left="w-[calc(50%-19.25rem)]" className={className}>
      <div className={`relative mx-auto flex w-full max-w-xl wrap-anywhere ${row}`}>
        <p className={children ? "mr-auto text-[1.0625rem] font-semibold" : "text-2xl leading-8 font-bold"}>
          {greeting}
        </p>
        {children}
      </div>
    </Band>
  );
}

/** The chosen face pops up on Today in the week. */
function pop(card: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const today = card.closest("main")?.querySelector('[aria-current="date"] [data-face] svg');
  const rise = today?.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], {
    delay: 120,
    duration: 420,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    fill: "backwards",
  });
  return () => rise?.cancel();
}

export type Saved = { tap: Tap; when: number; heavy: boolean };

type Props = {
  event: CalEvent;
  greeting: string;
  /** "Today, 7:30 PM" */
  time: string;
  /** Set once this question is answered. The card stays and says so. */
  saved?: Saved | null;
  /** The patient chose this one from a list, so the focus follows to it. */
  picked?: boolean;
  /** The line already saved with this check-in. */
  kept?: string;
  onSaved: (tap: Tap) => void;
  onSkipped: (message: string) => void;
  /** The text field opened or closed, so the page can ease around it. */
  onWriting: () => void;
  /** Puts a saved answer away. */
  onDone: () => void;
};

/**
 * One question and three faces. The faces are the action, so there is no main button.
 * A check-in the patient started has no event: it can only be answered or closed.
 */
export function CheckinCard({ event, greeting, time, saved, picked, kept = "", onSaved, onSkipped, onWriting, onDone }: Props) {
  const [open, setOpen] = useState(false);
  const write = (now: boolean) => {
    setOpen(now);
    onWriting();
  };
  const [line, setLine] = useState(kept);
  const card = useRef<HTMLElement>(null);
  const anytime = isAnytime(event.id);
  const question = saved ? (anytime || isDay(event.id) ? `Your day was ${saved.tap}.` : `Saved. ${event.title} was ${saved.tap}.`) : anytime ? "How are you right now?" : promptText(event);
  const heading = `mt-3 w-full ${question.length > 34 ? "text-[1.625rem] wide:text-3xl" : "text-[2.375rem] tracking-[-0.02em] wide:text-4xl"}`;
  const next = saved ? followUp(event, saved.tap) : null;
  // One of the ready answers was picked: ask one thing more about it.
  const more = next?.answers.find((a) => a.line === kept)?.more;
  const ask = more ?? next?.opening;
  // The ready answers are up, with a place for her own words among them.
  const choosing = next && !kept;
  // Typed before an answer was picked. It is saved with the answer.
  const draft = saved ? "" : (line ?? "").trim();
  const writing = useRef<HTMLButtonElement>(null);
  const keep = () => update((s) => addLine(s, event.id, line));

  // After risky words the chosen face is alone, so nothing smiles next to it. A tap on it brings the others back.
  const [all, setAll] = useState(false);
  const alone = saved?.heavy && !all;
  const answer = (tap: Tap) => {
    // A ready answer belongs to the face it was picked under. Her own words stay.
    const words = more && line.trim() === kept ? "" : line;
    setLine(words);
    update((s) => saveCheckin(s, event.id, tap, words));
    if (open) write(false);
    onSaved(tap);
  };

  const when = saved?.when;
  useEffect(() => {
    // Only straight after the tap, not when the card comes back into view.
    if (when && Date.now() - when < 300) return pop(card.current!);
  }, [when]);

  return (
    <section ref={card} aria-label={saved ? "Saved" : "Check-in"} data-writing={open || undefined}>
      <Green greeting={greeting} className="pb-24">
        {saved || anytime || picked ? (
          <Heading key={saved ? "saved" : "ask"} as="h2" className={heading}>
            {question}
          </Heading>
        ) : (
          <h2 className={heading}>{question}</h2>
        )}
        <p className="mt-2 mr-auto text-on-deep-muted">{time}</p>
        {/* On the row of the time, so no row is left empty. */}
        <div className="mt-2 ml-auto flex flex-wrap gap-1.5">
          {saved ? (
            <button
              type="button"
              className={onGreen}
              onClick={() => {
                // Words already typed are kept, and checked for risk like any other.
                if (open) keep();
                onDone();
              }}
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              aria-label={anytime ? "Close" : "Skip this check-in"}
              className={onGreen}
              onClick={() => {
                update((s) => (anytime ? closeAnytime : skipEvent)(s, event.id, line));
                onSkipped(anytime ? "" : "Okay, skipped.");
              }}
            >
              {anytime ? "Close" : "Skip"}
            </button>
          )}
        </div>
      </Green>

      <div className="relative mx-auto -mt-18 w-full max-w-[38.5rem] px-5">
        {saved ? <p className="sr-only">Today: {words[saved.tap]}</p> : null}
        {/* The faces stay buttons after an answer, so another one is only a tap away. */}
        <div className={alone ? "grid grid-cols-3 gap-2.5" : faceGrid}>
          {taps
            .filter((tap) => !alone || tap === saved?.tap)
            .map((tap) => {
              const again = tap === saved?.tap;
              return <FaceChoice key={tap} tap={tap} chosen={saved?.tap ?? null} className={alone ? "col-start-2" : ""} onClick={() => (again ? setAll(true) : answer(tap))} />;
            })}
        </div>

        {/* Another key, so what comes back fades in. */}
        <div data-area>
        <div key={open ? "write" : "read"} className={`flow-root ${open ? "" : "animate-[fade-in_300ms_var(--ease-out)]"}`}>
        {open ? (
          <div className="mt-3">
            <WriteField
              id="line"
              topic={event.id}
              label={saved ? ask : "One line, if you like. Tap an answer to save it."}
              value={line}
              max={MAX_LINE}
              onChange={setLine}
              onBack={() => {
                // After an answer Back means leave it as it was. Before one, the words wait for the answer.
                if (saved) setLine(more ? `${kept} ` : kept);
                write(false);
                requestAnimationFrame(() => writing.current?.focus({ preventScroll: true }));
              }}
              onSave={
                saved
                  ? () => {
                      keep();
                      write(false);
                    }
                  : undefined
              }
            />
          </div>
        ) : saved && kept ? (
          <p className="mt-4 wrap-anywhere">“{kept}”</p>
        ) : draft ? (
          <div className="mt-4 wrap-anywhere">
            <p>“{draft}”</p>
            <p className="mt-1 text-sm text-muted">Tap an answer to save it.</p>
          </div>
        ) : next ? (
          <div className="mt-4 grid *:[grid-area:1/1]">
            {/* All three sets share one place, as tall as the tallest, so nothing below moves when the answer changes. */}
            {taps
              .filter((tap) => tap !== saved!.tap)
              .map((tap) => {
                const other = followUp(event, tap);
                return (
                  <div key={tap} aria-hidden="true" data-room className="invisible">
                    <div className="text-lg font-semibold">{other.opening}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {other.answers.map((a) => (
                        <span key={a.line} className={ready}>
                          {a.line}
                        </span>
                      ))}
                      <span className={ownWords}>
                        <Icon name="edit" className="size-4.5 shrink-0" />
                        Something else
                      </span>
                    </div>
                  </div>
                );
              })}
            <div role="group" aria-labelledby="follow-up">
              <p id="follow-up" className="text-lg font-semibold">
                {next.opening}
              </p>
              <div key={saved?.tap} className="rises mt-2 flex flex-wrap gap-2">
                {next.answers.map((a) => (
                  <button
                    key={a.line}
                    type="button"
                    className={`${ready} text-left transition duration-200 ease-out hover:bg-accent-soft active:scale-96`}
                    onClick={() => {
                      // A space after it, so more words can follow.
                      setLine(`${a.line} `);
                      update((s) => addLine(s, event.id, a.line));
                      // The answers go away. The next question takes the focus.
                      requestAnimationFrame(() => writing.current?.focus({ preventScroll: true }));
                    }}
                  >
                    {a.line}
                  </button>
                ))}
                {/* Her own words are one more answer, so they sit with the others. */}
                <button
                  ref={writing}
                  type="button"
                  className={`${ownWords} text-left transition duration-200 ease-out hover:bg-accent-soft active:scale-96`}
                  onClick={() => write(true)}
                >
                  <Icon name="edit" className="size-4.5 shrink-0" />
                  Something else
                </button>
              </div>
            </div>
          </div>
        ) : null}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          {open || choosing ? (
            <span />
          ) : (
            <button ref={writing} type="button" className={`${textButton} text-left font-semibold ${more ? "text-base!" : ""} text-accent`} onClick={() => write(true)}>
              <Icon name="edit" className="size-4.5 shrink-0" />
              {more ?? (kept || draft ? "Edit your line" : "Tell me more")}
            </button>
          )}
          {/* Not right after a ready answer: it would land under the finger that picked it. */}
          {anytime || more ? null : (
            <button
              type="button"
              className={`${textButton} text-[0.8125rem] text-muted`}
              onClick={() => {
                update((s) => muteEvent(s, event.id, line));
                onSkipped("Okay, I won't bring this up again. You can undo it in My notes.");
              }}
            >
              <Icon name="mute" className="size-4.5" />
              Don&apos;t bring this up again
            </button>
          )}
        </div>
        </div>
        </div>
      </div>
    </section>
  );
}
