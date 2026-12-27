"use client";

import Link from "next/link";
import { useState } from "react";
import { MoodFace } from "@/components/art";
import { EntryText, entryLine } from "@/components/entry-row";
import { Icon } from "@/components/icon";
import { PageTop, topTag } from "@/components/page-top";
import { Original, Swapped } from "@/components/swapped";
import { unfold } from "@/components/ui";
import { aiView, type Row } from "@/lib/ai-view";
import { eventById } from "@/lib/events";
import { useAppState } from "@/lib/store";

const card = "rounded-card bg-card p-4.5 shadow-soft";
const shut = "invisible transition-[visibility] duration-300";
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const label = "text-[0.8125rem] font-semibold text-muted";
const link =
  "inline-flex min-h-11 items-center gap-2 font-semibold text-accent-strong underline underline-offset-4";

/** One check-in where something is replaced: what the AI reads, in full. A tap shows what Ana wrote. */
function Replaced({ row }: { row: Row }) {
  const [open, setOpen] = useState(false);
  const { entry, title } = row;
  return (
    <li className="@container border-t border-line first:border-0">
      <div className="relative flex gap-3 py-3.5">
        <MoodFace
          tap={entry.tap}
          className="size-10 shrink-0 @max-[16rem]:hidden"
        />
        <EntryText
          at={entry.at}
          tap={entry.tap}
          title={
            <h3 className="leading-snug!">
              {/* 44 px to tap, without pushing the text apart. */}
              <button
                type="button"
                aria-expanded={open}
                className="-my-3 py-3 text-left font-semibold after:absolute after:inset-0"
                onClick={() => setOpen(!open)}
              >
                <Swapped text={title} />
              </button>
            </h3>
          }
        >
          {entry.line ? (
            <p className={entryLine}>
              <Swapped text={entry.line} />
            </p>
          ) : null}
        </EntryText>
        <Icon
          name="chevron"
          className={`size-4.5 shrink-0 self-center text-muted transition-transform duration-300 ease-out ${open ? "-rotate-90" : "rotate-90"}`}
        />
      </div>
      <div className="fold" data-open={open || undefined}>
        <div inert={!open} className={open ? "" : shut}>
          <div className="mb-3 ml-13 rounded-2xl @max-[16rem]:ml-0 bg-bg px-3.5 py-2.5 wrap-anywhere">
            <p className={label}>You wrote</p>
            <p className="font-semibold">
              <Original text={title} />
            </p>
            {entry.line ? (
              <p className="text-[0.9375rem]">
                <Original text={entry.line} />
              </p>
            ) : null}
            <Link href="/notes" className={link}>
              Remove this check-in in My notes
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

/** One check-in with nothing to replace, shown as it is. */
function Untouched({ row }: { row: Row }) {
  const { entry, title } = row;
  return (
    <li className="@container border-t border-line first:border-0">
      <div className="flex gap-3 py-3.5">
        <MoodFace
          tap={entry.tap}
          className="size-10 shrink-0 @max-[16rem]:hidden"
        />
        <EntryText title={<p className="leading-snug font-semibold">{title}</p>} at={entry.at} tap={entry.tap}>
          {entry.line ? <p className={entryLine}>{entry.line}</p> : null}
        </EntryText>
      </div>
    </li>
  );
}

export default function AiView() {
  const state = useAppState();
  if (!state) return null;
  const { replaced, untouched, notSent, example } = aiView(state);
  const sending = replaced.length + untouched.length;
  // Said once, in the first card there is.
  const neverGets = (
    <p className="mt-1 text-sm text-muted">
      It never gets your own words for Dr. Lim or your mood question answers.
    </p>
  );
  const fix = "If a name stayed, remove that check-in in My notes.";

  return (
    <main className="flex flex-1 flex-col">
      <PageTop step="ai-view" title="What the AI sees">
        {sending ? (
          <p className={`${topTag} font-semibold`}>
            <Icon name="checkin" className="size-4.5" />
            {plural(sending, "check-in", "check-ins")}
          </p>
        ) : null}
        {notSent.length ? (
          <p className={`${topTag} font-semibold`}>
            <Icon name="forget" className="size-4.5" />
            {notSent.length} not sent
          </p>
        ) : null}
      </PageTop>
      <div className={`relative mx-auto -mt-17 grid w-full max-w-[70rem] grid-cols-[minmax(0,1fr)] gap-3.5 px-5 pb-6 wide:-mt-19 wide:items-start wide:gap-x-5 ${notSent.length ? "wide:grid-cols-[minmax(0,1fr)_23rem]" : ""}`}>
        <div className="slides flex min-w-0 flex-col gap-3.5">
          {sending === 0 ? (
            <section aria-label="Nothing to send" className={card}>
              <h2 className="text-xl">Nothing to send yet</h2>
              <p className="mt-1 text-muted">
                {state.entries.length
                  ? "Every check-in is removed or muted."
                  : "After a check-in, what the AI would read shows up here."}
              </p>
              {neverGets}
            </section>
          ) : null}
          {example ? (
            <section aria-label="One example" className={card}>
              <h2 className="pt-0.5 text-2xl leading-tight! wrap-anywhere">
                What the AI reads instead of {example.what}
              </h2>
              <div className="mt-3.5 grid gap-2.5 wide:grid-cols-2">
                <div className="rounded-2xl bg-bg px-3.5 py-3 text-lg leading-snug wrap-anywhere">
                  <p className={label}>You wrote</p>
                  <p>
                    <Original text={example.entry.line ?? ""} />
                  </p>
                </div>
                <div className="rounded-2xl bg-accent-soft px-3.5 py-3 text-lg leading-snug wrap-anywhere">
                  <p className={label}>The AI reads</p>
                  <p>
                    <Swapped
                      text={example.entry.line ?? ""}
                      delay={300}
                      plain
                    />
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted">
                The AI reads this only after you tap Approve in My notes.
              </p>
              {neverGets}
            </section>
          ) : null}
          {replaced.length ? (
            <section
              aria-label={`${plural(replaced.length, "check-in", "check-ins")} had a name or place replaced`}
              className={card}
            >
              <h2 className="text-xl leading-tight! wrap-anywhere">
                {plural(replaced.length, "check-in", "check-ins")} had a name or
                place replaced
              </h2>
              <p className="mt-1 text-sm text-muted">
                Open one to see what you wrote. {fix}
              </p>
              {example ? null : neverGets}
              <ul className="mt-2">
                {replaced.map((row) => (
                  <Replaced key={row.entry.eventId} row={row} />
                ))}
              </ul>
            </section>
          ) : null}
          {untouched.length ? (
            <section className={card}>
              {replaced.length ? null : (
                <div className="mb-1">
                  <p className="text-muted">
                    No names or places were replaced. A name can still stay: if
                    you spot one, remove that check-in in My notes.
                  </p>
                  {neverGets}
                </div>
              )}
              <details className={`group ${unfold}`}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 font-semibold [&::-webkit-details-marker]:hidden">
                  <Icon name="tick" className="size-5 shrink-0 text-accent" />
                  <span>{untouched.length} had nothing to replace</span>
                  <Icon
                    name="chevron"
                    className="ml-auto size-4.5 shrink-0 rotate-90 text-muted transition-transform duration-300 ease-out group-open:-rotate-90"
                  />
                </summary>
                <ul>
                  {untouched.map((row) => (
                    <Untouched key={row.entry.eventId} row={row} />
                  ))}
                </ul>
              </details>
            </section>
          ) : null}
        </div>
        {notSent.length ? (
          <section aria-label="Not sent" className={card}>
            <h2 className="text-lg font-bold tracking-[-0.015em]">
              {plural(notSent.length, "check-in", "check-ins")} not sent
            </h2>
            <p className="mt-1 text-sm text-muted">
              You removed or muted {notSent.length === 1 ? "it" : "them"}.
            </p>
            <ul className="mt-2">
              {notSent.map((e) => (
                <li
                  key={e.eventId}
                  className="@container border-t border-line first:border-0"
                >
                  <div className="flex gap-3 py-3.5">
                    <MoodFace
                      tap={e.tap}
                      className="size-10 shrink-0 @max-[16rem]:hidden"
                    />
                    <EntryText
                      title={
                        <p className="leading-snug font-semibold">
                          {eventById(e.eventId)?.title ?? "Check-in"}
                        </p>
                      }
                      at={e.at}
                      tap={e.tap}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/notes" className={link}>
              <Icon name="undo" className="size-4.5" />
              {notSent.length === 1
                ? "Bring it back in My notes"
                : "Bring them back in My notes"}
            </Link>
          </section>
        ) : null}
      </div>
    </main>
  );
}
