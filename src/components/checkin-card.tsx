"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAX_LINE, addLine, closeAnytime, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime, isDay, type CalEvent } from "@/lib/events";
import { followUp } from "@/lib/follow-ups";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { GoldLines, MoodFace } from "./art";
import { Heading } from "./focus";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";
import { words } from "./week-strip";

const taps: Tap[] = ["good", "okay", "hard"];
const tile = "flex min-h-35.5 flex-col items-center justify-center gap-2.5 rounded-card px-1.5 pt-3.5 pb-3 text-[1.0625rem] font-semibold shadow-soft";
const face = "h-auto w-full max-w-19.5";
const textButton = "inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-field text-sm hover:underline hover:underline-offset-4";
const onGreen = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border border-on-deep-muted px-3.5 text-sm font-semibold text-on-deep transition duration-200 ease-out hover:bg-deep-raised";

/** The dark green part at the top of the check-in. The header above it has the same colour. */
export function Green({ greeting, className = "pb-7", children }: { greeting: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`grain relative overflow-clip bg-deep px-5 pt-3 text-on-deep rounded-b-[28px] ${className}`}>
      {/* Only in the room beside the words, and still, because this comes back with every question. */}
      <div aria-hidden="true" className="max-wide:hidden mask-[linear-gradient(transparent,black_45%)] absolute inset-0 [&_path]:animate-none!">
        <div className="absolute inset-y-0 left-0 w-[calc(50%-19.25rem)] overflow-clip">
          <div className="absolute bottom-0 left-0 h-[820px] w-[390px]">
            <GoldLines />
          </div>
        </div>
        <div className="absolute inset-y-0 right-0 w-[calc(50%-19.25rem)] overflow-clip">
          <div className="absolute top-0 right-0 h-[820px] w-[390px]">
            <GoldLines />
          </div>
        </div>
      </div>
      <div className="relative mx-auto flex w-full max-w-xl flex-wrap items-center gap-x-2 wrap-anywhere">
        <p data-week className={children ? "mr-auto text-[1.0625rem] font-semibold" : "text-2xl leading-8 font-bold"}>
          {greeting}
        </p>
        {children}
      </div>
    </div>
  );
}

/** A copy of the chosen face leaves its tile and lands on Today, which then shows it. */
function fly(card: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const chosen = card.querySelector("[data-chosen]");
  const from = chosen?.querySelector("svg");
  if (!chosen || !from) return;
  const move = "cubic-bezier(0.65, 0, 0.35, 1)";
  chosen.animate([{ backgroundColor: "var(--color-surface)", color: "var(--color-ink)", offset: 0 }], { duration: 200, easing: move });
  const main = card.closest("main");
  // The week slides in again after a note was open. End that first, so the face knows where to land.
  main?.querySelectorAll("[data-week]").forEach((part) => part.getAnimations({ subtree: true }).forEach((a) => a.finish()));
  const spot = main?.querySelector('[aria-current="date"] [data-face] svg');
  if (!main || !spot) return;
  const [a, b] = [from.getBoundingClientRect(), spot.getBoundingClientRect()];
  if (!a.width || !b.width) return;
  const copy = from.cloneNode(true) as SVGElement;
  copy.setAttribute("class", "pointer-events-none fixed top-0 left-0 z-10 origin-top-left");
  copy.style.width = `${b.width}px`;
  main.append(copy);
  const flight = copy.animate(
    [{ transform: `translate(${a.x}px,${a.y}px) scale(${a.width / b.width})` }, { transform: `translate(${b.x}px,${b.y}px) scale(1)` }],
    { duration: 750, easing: move, fill: "forwards" },
  );
  flight.finished.catch(() => {}).then(() => copy.remove());
  const landing = spot.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 750 });
  return () => {
    flight.cancel();
    landing.cancel();
    copy.remove();
  };
}

export type Saved = { tap: Tap; when: number; heavy: boolean };

type Props = {
  event: CalEvent;
  greeting: string;
  /** "Today, 7:30 PM" */
  time: string;
  /** Set once this question is answered. The card stays and says so. */
  saved?: Saved | null;
  /** The answer is in, and its three faces are back to pick another. */
  changing?: boolean;
  /** The line already saved with this check-in. */
  kept?: string;
  onSaved: (tap: Tap) => void;
  onSkipped: (message: string) => void;
  onChange: (changing: boolean) => void;
  /** Puts a saved answer away. */
  onDone: () => void;
};

/**
 * One question and three faces. The faces are the action, so there is no main button.
 * A check-in the patient started has no event: it can only be answered or closed.
 */
export function CheckinCard({ event, greeting, time, saved, changing, kept = "", onSaved, onSkipped, onChange, onDone }: Props) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState(kept);
  const card = useRef<HTMLElement>(null);
  const anytime = isAnytime(event.id);
  const question = saved ? (anytime ? "Saved." : `Saved. ${isDay(event.id) ? "Your day" : event.title} was ${saved.tap}.`) : anytime ? "How are you right now?" : promptText(event);
  const heading = `order-1 mt-3 w-full ${question.length > 34 ? "text-[1.625rem] wide:text-3xl" : "text-[2.375rem] tracking-[-0.02em] wide:text-4xl"}`;
  const next = saved ? followUp(event, saved.tap) : null;
  // One of the ready answers was picked: ask one thing more about it.
  const more = next?.answers.find((a) => a.line === kept)?.more;
  const ask = more ?? next?.question;
  const writing = useRef<HTMLButtonElement>(null);
  const keep = () => update((s) => addLine(s, event.id, line));

  const when = saved?.when;
  useEffect(() => {
    // Only straight after the tap, not when the card comes back into view.
    if (when && Date.now() - when < 300) return fly(card.current!);
  }, [when]);

  return (
    <section ref={card} aria-label={saved ? "Saved" : "Check-in"} data-writing={open || undefined}>
      <Green greeting={greeting} className="pb-24">
        {saved || changing || anytime ? (
          <Heading key={saved ? "saved" : "ask"} as="h2" className={heading}>
            {question}
          </Heading>
        ) : (
          <h2 className={heading}>{question}</h2>
        )}
        <p className="order-1 mt-2 w-full text-on-deep-muted">{time}</p>
        {/* Shown next to the greeting, but read after the question it is about. */}
        <div className="ml-auto flex flex-wrap gap-1.5">
          {saved ? (
            <>
              {open ? null : (
                <button type="button" className={onGreen} onClick={() => onChange(true)}>
                  Change
                </button>
              )}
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
            </>
          ) : changing ? (
            <button type="button" className={onGreen} onClick={() => onChange(false)}>
              Cancel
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
        {saved ? (
          <>
            <p className="sr-only">Today: {words[saved.tap]}</p>
            {/* After a hard answer only that face stays, so nothing smiles next to it. */}
            <div aria-hidden="true" className="grid grid-cols-3 gap-2.5">
              {taps
                .filter((tap) => !saved.heavy || tap === saved.tap)
                .map((tap) => {
                  const chosen = tap === saved.tap;
                  return (
                    <span key={tap} data-chosen={chosen || undefined} className={`${tile} ${chosen ? "bg-leaf text-on-deep" : "bg-surface"} ${saved.heavy ? "col-start-2" : ""}`}>
                      <MoodFace tap={tap} className={face} />
                      {words[tap]}
                    </span>
                  );
                })}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2.5">
            {taps.map((tap) => (
              <button
                key={tap}
                type="button"
                className={`${tile} bg-surface transition duration-200 ease-out hover:bg-accent-soft active:scale-96`}
                onClick={() => {
                  update((s) => saveCheckin(s, event.id, tap, line));
                  setOpen(false);
                  onSaved(tap);
                }}
              >
                <MoodFace tap={tap} className={face} />
                {words[tap]}
              </button>
            ))}
          </div>
        )}

        {open ? (
          <div className="mt-3">
            <label htmlFor="line" className="text-sm font-semibold">
              {saved ? ask : "One line, if you like. Then tap an answer to save it."}
            </label>
            <textarea id="line" autoFocus onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)} rows={2} maxLength={MAX_LINE} value={line} onChange={(e) => setLine(e.target.value)} className={`mt-1.5 resize-none ${fieldClass}`} />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {line.length}/{MAX_LINE}
              </p>
              {saved ? (
                <Button
                  onClick={() => {
                    keep();
                    setOpen(false);
                  }}
                >
                  Save
                </Button>
              ) : null}
            </div>
          </div>
        ) : saved && kept ? (
          <p className="mt-4 wrap-anywhere">“{kept}”</p>
        ) : next ? (
          <div role="group" aria-labelledby="follow-up" className="mt-4">
            <p id="follow-up" className="text-lg font-semibold">
              {next.question}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {next.answers.map((a) => (
                <button
                  key={a.line}
                  type="button"
                  className="min-h-11 rounded-btn bg-surface px-4 py-2 text-left text-[0.9375rem] shadow-soft transition duration-200 ease-out hover:bg-accent-soft active:scale-96"
                  onClick={() => {
                    // A space after it, so more words can follow.
                    setLine(`${a.line} `);
                    update((s) => addLine(s, event.id, a.line));
                    // The answers go away. The next question takes the focus.
                    writing.current?.focus({ preventScroll: true });
                  }}
                >
                  {a.line}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          {open ? (
            <span />
          ) : (
            <button ref={writing} type="button" className={`${textButton} text-left font-semibold ${more ? "text-base!" : ""} text-accent`} onClick={() => setOpen(true)}>
              <Icon name="edit" className="size-4.5 shrink-0" />
              {more ?? (saved ? (kept ? "Edit your line" : "Write my own") : "Tell me more")}
            </button>
          )}
          {/* Not right after a ready answer: it would land under the finger that picked it. */}
          {anytime || changing || more ? null : (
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
    </section>
  );
}
