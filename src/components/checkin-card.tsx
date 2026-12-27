"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAX_LINE, closeAnytime, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import { isAnytime, type CalEvent } from "@/lib/events";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { formatWhen } from "@/lib/time";
import { MoodFace } from "./art";
import { Heading } from "./focus";
import { Icon, eventIcon } from "./icon";
import { fieldClass } from "./ui";
import { words } from "./week-strip";

const taps: Tap[] = ["good", "okay", "hard"];
const tile = "flex flex-col items-center gap-1.5 rounded-2xl pt-2.5 pb-2 font-semibold";
const textButton = "inline-flex min-h-11 min-w-11 items-center gap-1 rounded-field font-medium hover:underline hover:underline-offset-4";

/** A dot leaves the chosen face and lands on today's place in the week, which then shows the face. */
function fly(card: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const chosen = card.querySelector("[data-chosen]");
  const face = chosen?.querySelector("svg");
  if (!chosen || !face) return;
  const move = "cubic-bezier(0.65, 0, 0.35, 1)";
  // The tile turns green and the face grows a little.
  chosen.animate([{ backgroundColor: "var(--color-surface)", color: "var(--color-ink)", offset: 0 }], { duration: 200, easing: move });
  face.animate([{ scale: 1, offset: 0 }], { duration: 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  const main = card.closest("main");
  // The week slides in again after a note was open. End that first, so the dot knows where to land.
  main?.querySelectorAll("[data-week]").forEach((part) => part.getAnimations({ subtree: true }).forEach((a) => a.finish()));
  const spot = main?.querySelector('[aria-current="date"] [data-face]');
  if (!main || !spot) return;
  const middle = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
  };
  const [a, b] = [middle(face), middle(spot)];
  if (!a || !b) return;
  const dot = document.createElement("i");
  dot.setAttribute("aria-hidden", "true");
  dot.className = "pointer-events-none fixed top-0 left-0 z-30 -m-[7px] size-3.5 rounded-full bg-accent";
  main.append(dot);
  const flight = dot.animate(
    [
      { transform: `translate(${a[0]}px,${a[1]}px)` },
      { transform: `translate(${(a[0] + b[0]) / 2 + 30}px,${(a[1] + b[1]) / 2 - 30}px)` },
      { transform: `translate(${b[0]}px,${b[1]}px)` },
    ],
    { duration: 480, easing: move },
  );
  flight.finished.catch(() => {}).then(() => dot.remove());
  const landing = spot.firstElementChild?.animate([{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1 }], {
    duration: 320,
    delay: 480,
    fill: "backwards",
  });
  return () => {
    flight.cancel();
    landing?.cancel();
    dot.remove();
  };
}

export type Saved = { tap: Tap; when: number; heavy: boolean };

type Props = {
  event: CalEvent;
  /** Set once this question is answered. The card stays and says so. */
  saved?: Saved | null;
  onSaved: (tap: Tap) => void;
  onSkipped: (message: string) => void;
  /** Puts a saved answer away. */
  onDone: () => void;
  /** What follows a saved answer. */
  children?: ReactNode;
};

/**
 * One question and three faces. The faces are the action, so there is no main button.
 * A check-in the patient started has no event: it can only be answered or closed.
 */
export function CheckinCard({ event, saved, onSaved, onSkipped, onDone, children }: Props) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState("");
  const card = useRef<HTMLElement>(null);
  const anytime = isAnytime(event.id);
  const question = anytime ? "How are you right now?" : promptText(event);
  const heading = `mt-1 mb-2 ${question.length > 40 ? "text-xl leading-7!" : "text-[1.625rem] leading-8!"}`;
  const writing = open && !saved;

  const when = saved?.when;
  useEffect(() => {
    // Only straight after the tap, not when the card comes back into view.
    if (when && Date.now() - when < 300) return fly(card.current!);
  }, [when]);

  return (
    <section ref={card} aria-label={saved ? "Saved" : "Check-in"} data-writing={writing || undefined} className="rounded-card bg-card p-4 pb-3 wide:p-5">
      {/* A long word at large text breaks rather than leaving the page. */}
      <div className="wrap-anywhere">
        <div className="flex items-center gap-3">
          <span className="grid size-10.5 shrink-0 place-items-center rounded-full bg-surface text-accent">
            <Icon name={eventIcon(event.title)} className="size-5.5" />
          </span>
          <div className="min-w-0 flex-1 leading-5">
            <p className="font-medium">{event.title}</p>
            <p className="text-sm leading-5 text-muted">{formatWhen(event.end)}</p>
          </div>
          {/* Up here, so it is in view above the hotline. */}
          {saved ? (
            <button type="button" className={`${textButton} shrink-0 justify-center px-2 text-accent`} onClick={onDone}>
              Done
            </button>
          ) : (
            <button
              type="button"
              aria-label={anytime ? "Close" : "Skip this check-in"}
              className={`${textButton} shrink-0 justify-center px-2 text-muted`}
              onClick={() => {
                update((s) => (anytime ? closeAnytime : skipEvent)(s, event.id, line));
                onSkipped(anytime ? "" : "Okay, skipped.");
              }}
            >
              {anytime ? "Close" : "Skip"}
            </button>
          )}
        </div>
        {saved ? (
          <Heading key="saved" as="h2" className="mt-1 mb-2 text-[1.625rem] leading-8!">
            Saved.
          </Heading>
        ) : anytime ? (
          <Heading as="h2" className={heading}>
            {question}
          </Heading>
        ) : (
          <h2 className={heading}>{question}</h2>
        )}
      </div>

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
                  <span key={tap} data-chosen={chosen || undefined} className={`${tile} ${chosen ? "bg-accent text-on-accent" : "bg-surface"} ${saved.heavy ? "col-start-2" : ""}`}>
                    <MoodFace tap={tap} className={`size-13 ${chosen ? "scale-112" : ""}`} />
                    {words[tap]}
                  </span>
                );
              })}
          </div>
          <div className="mt-3 flex flex-col items-center gap-1">{children}</div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2.5">
            {taps.map((tap) => (
              <button
                key={tap}
                type="button"
                className={`${tile} bg-surface transition duration-200 ease-out hover:bg-accent-soft active:scale-96`}
                onClick={() => {
                  update((s) => saveCheckin(s, event.id, tap, line));
                  onSaved(tap);
                }}
              >
                <MoodFace tap={tap} className="size-13" />
                {words[tap]}
              </button>
            ))}
          </div>
          {open ? (
            <div className="mt-3">
              <label htmlFor="line" className="text-sm">
                One line, if you like. Then tap an answer to save it.
              </label>
              <textarea id="line" autoFocus rows={2} maxLength={MAX_LINE} value={line} onChange={(e) => setLine(e.target.value)} className={`mt-2 resize-none ${fieldClass}`} />
              <p className="mt-1 text-right text-sm text-muted">
                {line.length}/{MAX_LINE}
              </p>
            </div>
          ) : null}
          <div className="mt-0.5 -mb-2 flex flex-wrap items-center justify-between gap-x-2">
            {open ? (
              <span />
            ) : (
              <button type="button" className={`${textButton} text-sm text-accent`} onClick={() => setOpen(true)}>
                <Icon name="edit" className="size-4.5" />
                Add a line
              </button>
            )}
          {anytime ? null : (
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
        </>
      )}
    </section>
  );
}
