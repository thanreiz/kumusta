"use client";

import { useRef, useState } from "react";
import { MoodFace } from "@/components/art";
import { DeleteData } from "@/components/delete-data";
import { Doodle } from "@/components/doodle";
import { Ease } from "@/components/ease";
import { EntryText, entryLine } from "@/components/entry-row";
import { Icon, type IconName } from "@/components/icon";
import { Opens } from "@/components/opens";
import { PageTop, topTag } from "@/components/page-top";
import { Button } from "@/components/ui";
import { WriteField } from "@/components/write-field";
import { eventById } from "@/lib/events";
import { editPattern, forgetPattern, inHerWords, patterns, type Pattern } from "@/lib/learned";
import { PATIENT } from "@/lib/session-types";
import type { Entry, Tap } from "@/lib/state";
import { update, useAppState } from "@/lib/store";

const shut = "invisible transition-[visibility] duration-300";
/** The face of a sentence that is about a mood. The others are about something she wrote. */
const faces: Record<string, Tap> = { friends: "good", good: "good", family: "hard", days: "hard", mismatch: "okay" };
const icons: Record<string, IconName> = { home: "commute" };
const quiets = [
  ["nothing", "Nothing, that's okay"],
  ["hello", "One gentle hello"],
] as const;

/** One check-in a sentence comes from. */
function Reason({ entry }: { entry: Entry }) {
  return (
    <li className="@container border-t border-line first:border-0">
      <div className="flex gap-3 py-3">
        <MoodFace tap={entry.tap} className="size-10 @max-[16rem]:hidden" />
        <EntryText title={<p className="leading-snug font-semibold">{eventById(entry.eventId)?.title ?? "Check-in"}</p>} at={entry.at} tap={entry.tap}>
          {entry.line ? <p className={entryLine}>{entry.line}</p> : null}
        </EntryText>
      </div>
    </li>
  );
}

/** One thing Kumusta noticed, said in a sentence. It opens where it comes from, and what she can do with it. */
function Item({ pattern, onForget }: { pattern: Pattern; onForget: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const face = faces[pattern.id];
  const [before, after] = pattern.strong ? pattern.text.split(pattern.strong) : [pattern.text, ""];
  const close = () => {
    setDraft(null);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  };
  return (
    <section data-pattern={pattern.id} aria-label={pattern.text} className="@container">
      <Opens
        className="min-h-20! py-3! wide:min-h-20!"
        label={
          <span className="flex items-center gap-3.5 wide:gap-4 [&>:first-child]:@max-[15rem]:hidden">
            {face ? (
              <MoodFace tap={face} className="size-11" />
            ) : (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft">
                <Icon name={icons[pattern.id] ?? "quote"} className="size-5.5 text-accent" />
              </span>
            )}
            <h3 className="min-w-0 text-lg leading-snug! font-normal! tracking-normal! wide:text-xl">
              {before}
              {pattern.strong ? <strong className="font-semibold">{pattern.strong}</strong> : null}
              {after}
            </h3>
          </span>
        }
      >
        <div className="pb-4 wide:pl-15">
          <ul>
            {pattern.entries.map((e) => (
              <Reason key={e.eventId} entry={e} />
            ))}
          </ul>
          <Ease className="mt-1">
            {draft === null ? (
              <div className="flex flex-wrap gap-2">
                <Button ref={opener} variant="secondary" className="px-5!" onClick={() => setDraft(pattern.text)}>
                  <Icon name="edit" className="size-5" />
                  Say it your way
                </Button>
                <Button variant="secondary" className="px-5!" onClick={onForget}>
                  <Icon name="forget" className="size-5" />
                  Forget this
                </Button>
              </div>
            ) : (
              // Room for the outline of the field, which would be cut off at the edge.
              <div className="p-1">
                <WriteField
                  id={pattern.id}
                  topic="learned"
                  rows={3}
                  label="Say it your way"
                  value={draft}
                  max={200}
                  onChange={setDraft}
                  onBack={close}
                  onSave={() => {
                    update((s) => editPattern(s, pattern.id, draft));
                    close();
                  }}
                />
              </div>
            )}
          </Ease>
        </div>
      </Opens>
    </section>
  );
}

/** How long `.fold` takes to shut. */
const FOLD_MS = 380;

export default function Learned() {
  const state = useAppState();
  // Forgotten at once, and drawn a moment longer while it folds shut.
  const [leaving, setLeaving] = useState<{ pattern: Pattern; at: number }[]>([]);
  if (!state) return null;
  const list = patterns(state)
    .filter((p) => !leaving.some((l) => l.pattern.id === p.id))
    .map((pattern) => ({ pattern, gone: false }));
  for (const l of leaving) list.splice(l.at, 0, { pattern: l.pattern, gone: true });
  const empty = list.every((l) => l.gone);
  const words = inHerWords(state);
  // With check-ins here, an empty list after "Forget this" is the patient's choice, not too little to go on.
  const forgot = state.entries.length > 0 && Object.values(state.learned).includes(null);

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
      <div className="slides relative mx-auto -mt-17 flex w-full max-w-[70rem] flex-col gap-3.5 px-5 pb-6 wide:-mt-19">
        <div className="grid grid-cols-1 overflow-clip rounded-card bg-card shadow-soft wide:grid-cols-[19rem_minmax(0,1fr)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-accent-soft px-4.5 py-3.5 wide:flex-col wide:flex-nowrap wide:gap-3 wide:p-7 wide:text-center">
            <Doodle name="sitting" className="size-22 shrink-0 object-contain wide:h-46 wide:w-full" />
            <div className="min-w-0 flex-[1_1_9rem] wrap-anywhere wide:flex-none">
              <h2 className="text-xl wide:text-2xl">About you, {PATIENT}</h2>
              <p className="mt-0.5 text-[0.9375rem] text-muted">Only from your own check-ins</p>
            </div>
            {words ? (
              <figure className="w-full wrap-anywhere wide:mt-2 wide:border-t wide:border-ring-deep wide:pt-5">
                <blockquote className="text-lg leading-snug font-medium">“{words.text}”</blockquote>
                <figcaption className="mt-0.5 text-sm text-muted">You, after {words.title}</figcaption>
              </figure>
            ) : null}
          </div>
          <div className="min-w-0 px-4.5 py-1 wide:px-7 wide:py-4">
            {list.map(({ pattern, gone }, i) => (
              <div key={pattern.id} className="fold [&:first-child_details]:border-t-0" data-open={gone ? undefined : true} inert={gone} aria-hidden={gone || undefined}>
                <div>
                  <Item pattern={pattern} onForget={() => forget(pattern, i)} />
                </div>
              </div>
            ))}
            {/* Opens as the last sentence folds away, so what is below does not jump. */}
            <div className="fold" data-open={empty || undefined} aria-hidden={!empty || undefined}>
              <div className={empty ? "" : shut}>
                <h3 className="pt-4 text-xl">{forgot ? "All forgotten" : "Nothing yet"}</h3>
                <p className="mt-1 pb-4 text-muted">{forgot ? "You asked Kumusta to forget these." : "After a few check-ins, what Kumusta notices shows up here."}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-card bg-card px-4.5 py-1 shadow-soft wide:px-7">
          <section aria-label="If I don't hear from you" className="[&>details]:border-t-0">
            <Opens
              label={
                <span className="flex flex-wrap items-baseline gap-x-3">
                  If I don&apos;t hear from you
                  <span className="text-[0.9375rem] text-muted">{quiets.find(([quiet]) => quiet === (state.quiet ?? "nothing"))![1]}</span>
                </span>
              }
            >
              <fieldset className="min-w-0 pb-4">
                <legend className="sr-only">If I don&apos;t hear from you</legend>
                <div className="flex flex-wrap gap-2">
                  {quiets.map(([quiet, label]) => {
                    const on = (state.quiet ?? "nothing") === quiet;
                    return (
                      <label
                        key={quiet}
                        className={`relative flex min-h-12 cursor-pointer items-center gap-2 rounded-btn px-5 py-2 font-semibold transition-colors duration-200 ${on ? "bg-accent text-on-accent" : "bg-bg hover:bg-accent-soft"}`}
                      >
                        {/* Over the whole answer, see-through, so a tap and a screen reader both find it. */}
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
            </Opens>
          </section>
          <DeleteData />
        </div>
      </div>
    </main>
  );
}
