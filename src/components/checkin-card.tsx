"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAX_LINE, addLine, closeAnytime, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime, type CalEvent } from "@/lib/events";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { MoodFace } from "./art";
import { Heading } from "./focus";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";
import { words } from "./week-strip";

const taps: Tap[] = ["good", "okay", "hard"];
const tile = "flex min-h-35.5 flex-col items-center justify-center gap-2.5 rounded-card px-1.5 pt-3.5 pb-3 text-[1.0625rem] font-semibold shadow-soft";
const face = "h-auto w-full max-w-19.5";
const textButton = "inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-field text-sm hover:underline hover:underline-offset-4";
const onGreen = "inline-flex min-h-11 min-w-11 items-center justify-end rounded-field text-[0.9375rem] font-semibold text-on-deep hover:underline hover:underline-offset-4";
/** What the small button asks once an answer is in. */
const asks: Record<Tap, string> = { good: "What made it good?", okay: "What kind of okay?", hard: "What made it hard?" };

/** The dark green part at the top of the check-in. The header above it has the same colour. */
export function Green({ greeting, className = "pb-7", children }: { greeting: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`flow-root bg-deep px-5 text-on-deep rounded-b-[28px] ${className}`}>
      <div className="mx-auto w-full max-w-xl wrap-anywhere">
        <p data-week className={children ? "pt-3 text-on-deep-muted" : "pt-3 text-2xl leading-8 font-bold"}>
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
  const question = saved ? (anytime ? "Saved." : `Saved. ${event.title} was ${saved.tap}.`) : anytime ? "How are you right now?" : promptText(event);
  const heading = `mt-1 ${question.length > 34 ? "text-[1.625rem]" : "min-h-[2.28em] wide:min-h-0 text-[2.375rem] tracking-[-0.02em]"}`;
  const ask = saved ? asks[saved.tap] : "Tell me more";
  const keep = () => update((s) => addLine(s, event.id, line));

  const when = saved?.when;
  useEffect(() => {
    // Only straight after the tap, not when the card comes back into view.
    if (when && Date.now() - when < 300) return fly(card.current!);
  }, [when]);

  return (
    <section ref={card} aria-label={saved ? "Saved" : "Check-in"} data-writing={open || undefined}>
      <Green greeting={greeting} className="pb-20">
        {saved || changing || anytime ? (
          <Heading key={saved ? "saved" : "ask"} as="h2" className={heading}>
            {question}
          </Heading>
        ) : (
          <h2 className={heading}>{question}</h2>
        )}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
          <p className="text-[0.9375rem] text-on-deep-muted">{time}</p>
          {saved ? (
            <div className="flex gap-3">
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
            </div>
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
            <textarea id="line" autoFocus rows={2} maxLength={MAX_LINE} value={line} onChange={(e) => setLine(e.target.value)} className={`mt-1.5 resize-none ${fieldClass}`} />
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
          <p className="mt-3 wrap-anywhere">“{kept}”</p>
        ) : null}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          {open ? (
            <span />
          ) : (
            <button type="button" className={`${textButton} font-semibold text-accent`} onClick={() => setOpen(true)}>
              <Icon name="edit" className="size-4.5" />
              {saved && kept ? "Edit your line" : ask}
            </button>
          )}
          {anytime || changing ? null : (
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
