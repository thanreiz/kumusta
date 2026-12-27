"use client";

import { useState } from "react";
import { MoodFace } from "@/components/art";
import { DeleteData } from "@/components/delete-data";
import { Icon } from "@/components/icon";
import { PageTop, topTag } from "@/components/page-top";
import { Button, fieldClass } from "@/components/ui";
import { eventById } from "@/lib/events";
import { editPattern, forgetPattern, patterns, weekdays, type Pattern } from "@/lib/learned";
import type { Entry } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { formatDay } from "@/lib/time";

const card = "rounded-card bg-card p-4.5 shadow-soft";

/** The check-ins a point comes from. */
function Reasons({ entries, big }: { entries: Entry[]; big?: boolean }) {
  return (
    <ul className="wrap-anywhere">
      {entries.map((e) => (
        <li key={e.eventId} className="flex gap-3 border-t border-line py-3 first:border-0">
          <MoodFace tap={e.tap} className={big ? "size-10" : "size-8"} />
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-semibold">{eventById(e.eventId)?.title ?? "Check-in"}</p>
            <p className="text-sm text-muted">{formatDay(e.at)}</p>
            {e.line ? <p className="mt-0.5 text-sm">“{e.line}”</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The week. A marked day opens its check-ins. An unmarked one is only a dot: there is nothing to point out. */
function Week({ days }: { days: NonNullable<Pattern["days"]> }) {
  const newest = [...days].sort((a, b) => Date.parse(b.entries[0].at) - Date.parse(a.entries[0].at))[0];
  const [picked, setPicked] = useState(newest.day);
  const open = days.find((d) => d.day === picked) ?? newest;
  const cell = "flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-2 text-xs";
  return (
    <>
      <div role="group" aria-label="Harder days" className="mt-3 grid grid-cols-7">
        {weekdays.map((day) =>
          days.some((d) => d.day === day) ? (
            <button
              key={day}
              type="button"
              aria-label={day}
              aria-pressed={day === open.day}
              className={`${cell} transition-colors duration-200 ${day === open.day ? "bg-bg font-semibold" : "text-muted hover:bg-bg"}`}
              onClick={() => setPicked(day)}
            >
              <MoodFace tap="hard" className="size-9 wide:size-11" />
              {day.slice(0, 3)}
            </button>
          ) : (
            <span key={day} aria-hidden="true" className={`${cell} text-muted`}>
              <span className="flex size-9 items-center justify-center wide:size-11">
                <span className="size-2.5 rounded-full bg-line" />
              </span>
              {day.slice(0, 3)}
            </span>
          ),
        )}
      </div>
      <div className="mt-1.5 rounded-2xl bg-bg px-3.5">
        <Reasons key={open.day} entries={open.entries} />
      </div>
    </>
  );
}

/** The first few, and the rest on a tap, so the page stays short. */
function Some({ entries, shown, big }: { entries: Entry[]; shown: number; big?: boolean }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <div className="mt-1">
        <Reasons entries={all ? entries : entries.slice(0, shown)} big={big} />
      </div>
      {entries.length > shown ? (
        <button
          type="button"
          aria-expanded={all}
          className="-mb-2 flex min-h-11 items-center gap-1 text-sm font-medium text-accent-strong"
          onClick={() => setAll(!all)}
        >
          {all ? "Show less" : `See all ${entries.length}`}
          <Icon name="chevron" className={`size-4 transition-transform duration-200 ${all ? "-rotate-90" : "rotate-90"}`} />
        </button>
      ) : null}
    </>
  );
}

function Item({ pattern, guess, onForget }: { pattern: Pattern; guess: boolean; onForget: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const good = pattern.id === "good";
  return (
    <section data-pattern={pattern.id} aria-label={pattern.text} className={card}>
      {draft === null ? (
        <div className="flex items-start justify-between gap-3">
          <h2 className={`min-w-0 pt-2 leading-tight! wrap-anywhere ${good ? "text-2xl" : "text-xl"}`}>{pattern.text}</h2>
          <button
            type="button"
            aria-label="Edit"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong transition duration-150 ease-out hover:bg-ring-deep active:scale-96"
            onClick={() => setDraft(pattern.text)}
          >
            <Icon name="edit" className="size-5" />
          </button>
        </div>
      ) : (
        <>
          <label htmlFor={pattern.id} className="text-sm">
            Say it your way
          </label>
          <textarea
            id={pattern.id}
            autoFocus
            rows={2}
            maxLength={200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`mt-2 ${fieldClass}`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button
              onClick={() => {
                update((s) => editPattern(s, pattern.id, draft));
                setDraft(null);
              }}
            >
              Save
            </Button>
            <Button variant="secondary" className="px-4!" onClick={onForget}>
              <Icon name="forget" className="size-5" />
              Forget
            </Button>
            <Button variant="quiet" className="px-2!" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </>
      )}
      {guess ? <p className="mt-1.5 text-sm text-muted">This is a guess from your check-ins, and it can be wrong. Tap the pencil to change or forget it.</p> : null}
      {pattern.days ? <Week days={pattern.days} /> : <Some entries={pattern.entries} shown={good ? 3 : 1} big={good} />}
    </section>
  );
}

/** How long `.fold` takes to shut. */
const FOLD_MS = 320;

export default function Learned() {
  const state = useAppState();
  // Forgotten at once, and drawn a moment longer while it folds shut.
  const [leaving, setLeaving] = useState<{ pattern: Pattern; at: number }[]>([]);
  if (!state) return null;
  const list = patterns(state)
    .filter((p) => !leaving.some((l) => l.pattern.id === p.id))
    .map((pattern) => ({ pattern, gone: false }));
  for (const l of leaving) list.splice(l.at, 0, { pattern: l.pattern, gone: true });

  // What felt good is what the patient tapped. The rest are guesses, and the first one says so.
  const firstGuess = list.findIndex((l) => l.pattern.id !== "good" && !l.gone);

  const forget = (pattern: Pattern, at: number) => {
    update((s) => forgetPattern(s, pattern.id));
    setLeaving((all) => [...all, { pattern, at }]);
    setTimeout(() => setLeaving((all) => all.filter((l) => l.pattern.id !== pattern.id)), FOLD_MS);
  };

  return (
    <main className="flex flex-1 flex-col">
      <PageTop step="learned" title="What Kumusta learned">
        <p className={`${topTag} font-semibold`}>
          <Icon name="lock" className="size-4.5" />
          Only you see this. Not Dr. Lim, not the AI.
        </p>
      </PageTop>
      <div className="relative mx-auto -mt-17 grid w-full max-w-[70rem] grid-cols-[minmax(0,1fr)] px-5 pb-6 wide:-mt-19 wide:grid-cols-[minmax(0,1fr)_23rem] wide:items-start wide:gap-x-5">
        {/* Spaced by padding, not a gap, so a folded card leaves nothing behind. */}
        <div className="slides">
          {list.map(({ pattern, gone }, i) => (
            <div key={pattern.id} className="fold" data-open={gone ? undefined : true} inert={gone} aria-hidden={gone || undefined}>
              <div>
                <div className="pb-3.5">
                  <Item pattern={pattern} guess={i === firstGuess} onForget={() => forget(pattern, i)} />
                </div>
              </div>
            </div>
          ))}
          {list.length ? null : (
            <section className={`${card} mb-3.5`}>
              <h2 className="text-xl">Nothing yet</h2>
              <p className="mt-1 text-muted">After a few check-ins, what Kumusta notices shows up here.</p>
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3.5">
          <section aria-label="If I don't hear from you" className={card}>
            <fieldset>
              <legend className="text-lg font-bold tracking-[-0.015em]">If I don&apos;t hear from you</legend>
              <div className="mt-3 grid gap-2">
                {(
                  [
                    ["nothing", "Nothing, that's okay"],
                    ["hello", "One gentle hello"],
                  ] as const
                ).map(([quiet, label]) => {
                  const on = (state.quiet ?? "nothing") === quiet;
                  return (
                    <label
                      key={quiet}
                      className={`relative flex min-h-12 cursor-pointer items-center gap-2.5 rounded-btn px-4.5 py-2 font-semibold transition-colors duration-200 ${on ? "bg-accent text-on-accent" : "bg-bg hover:bg-accent-soft"}`}
                    >
                      {/* Over the whole row, see-through, so a tap and a screen reader both find it. */}
                      <input
                        type="radio"
                        name="quiet"
                        className="absolute inset-0 size-full cursor-pointer appearance-none rounded-btn"
                        checked={on}
                        onChange={() => update((s) => ({ ...s, quiet }))}
                      />
                      {on ? <Icon name="tick" className="size-4.5" /> : null}
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </section>
          <DeleteData />
        </div>
      </div>
    </main>
  );
}
