"use client";

import Link from "next/link";
import { useState } from "react";
import { MoodFace } from "@/components/art";
import { Icon } from "@/components/icon";
import { PageTop, topTag } from "@/components/page-top";
import { Original, Swapped } from "@/components/swapped";
import { words } from "@/components/week-strip";
import { aiView, type Row } from "@/lib/ai-view";
import { eventById } from "@/lib/events";
import { useAppState } from "@/lib/store";
import { formatDay } from "@/lib/time";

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
      <div className="relative flex gap-3 py-2.5">
        <MoodFace
          tap={entry.tap}
          className="mt-1 size-10 shrink-0 @max-[16rem]:hidden"
        />
        <div className="flex min-w-0 flex-1 flex-col wrap-anywhere">
          <h3 className="leading-snug!">
            <button
              type="button"
              aria-expanded={open}
              className="flex min-h-11 w-full items-center text-left font-semibold after:absolute after:inset-0"
              onClick={() => setOpen(!open)}
            >
              <span>
                <Swapped text={title} />
              </span>
            </button>
          </h3>
          {entry.line ? (
            <p className="-mt-1 text-[0.9375rem] leading-snug">
              <Swapped text={entry.line} />
            </p>
          ) : null}
          <p className={`text-sm text-muted ${entry.line ? "mt-0.5" : "mt-0.5 wide:-mt-1.5"}`}>
            {formatDay(entry.at)}, {words[entry.tap]}
          </p>
        </div>
        <Icon
          name="chevron"
          className={`mt-3.5 size-4.5 shrink-0 text-muted transition-transform duration-300 ease-out ${open ? "-rotate-90" : "rotate-90"}`}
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
    <li className="@container flex gap-3 border-t border-line py-3 first:border-0">
      <MoodFace
        tap={entry.tap}
        className="size-8 shrink-0 @max-[16rem]:hidden"
      />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="leading-snug font-semibold">{title}</p>
        {entry.line ? (
          <p className="text-[0.9375rem] leading-snug">{entry.line}</p>
        ) : null}
        <p className="text-sm text-muted">
          {formatDay(entry.at)}, {words[entry.tap]}
        </p>
      </div>
    </li>
  );
}

export default function AiView() {
  const state = useAppState();
  if (!state) return null;
  const { replaced, untouched, notSent, example } = aiView(state);
  const sending = replaced.length + untouched.length;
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
      <div className="relative mx-auto -mt-17 grid w-full max-w-[70rem] grid-cols-[minmax(0,1fr)] px-5 pb-6 wide:-mt-19 wide:grid-cols-[minmax(0,1fr)_23rem] wide:items-start wide:gap-x-5">
        <div className="slides flex min-w-0 flex-col gap-3.5 max-wide:mb-3.5">
          {sending === 0 ? (
            <section aria-label="Nothing to send" className={card}>
              <h2 className="text-xl">Nothing to send yet</h2>
              <p className="mt-1 text-muted">
                {state.entries.length
                  ? "Every check-in is removed or muted."
                  : "After a check-in, what the AI would read shows up here."}
              </p>
            </section>
          ) : null}
          {example ? (
            <section aria-label="One example" className={card}>
              <h2 className="pt-0.5 text-2xl leading-tight! wrap-anywhere">
                What does the AI read instead of {example.what}?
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
                <p className="mb-1 text-muted">
                  No names or places were replaced. A name can still stay: if
                  you spot one, remove that check-in in My notes.
                </p>
              )}
              <details className="group">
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
        <div className="flex min-w-0 flex-col gap-3.5">
          <section aria-label="What the AI never gets" className={card}>
            <h2 className="text-lg font-bold tracking-[-0.015em]">
              What the AI never gets
            </h2>
            <ul className="mt-1">
              {notSent.length ? (
                <li className="flex gap-3 border-t border-line py-3 first:border-0">
                  <Icon
                    name="forget"
                    className="mt-0.5 size-5 shrink-0 text-accent"
                  />
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p>
                      {plural(notSent.length, "check-in", "check-ins")} you
                      removed or muted
                    </p>
                    <ul>
                      {notSent.map((e) => (
                        <li key={e.eventId} className="text-sm text-muted">
                          {eventById(e.eventId)?.title ?? "Check-in"},{" "}
                          {formatDay(e.at)}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ) : null}
              <li className="flex gap-3 border-t border-line py-3 first:border-0">
                <Icon
                  name="quote"
                  className="mt-0.5 size-5 shrink-0 text-accent"
                />
                Your own words for Dr. Lim
              </li>
              <li className="flex gap-3 border-t border-line py-3 first:border-0">
                <Icon
                  name="clipboard"
                  className="mt-0.5 size-5 shrink-0 text-accent"
                />
                Your mood question answers
              </li>
            </ul>
            {notSent.length ? (
              <Link href="/notes" className={link}>
                <Icon name="undo" className="size-4.5" />
                {notSent.length === 1
                  ? "Bring it back in My notes"
                  : "Bring them back in My notes"}
              </Link>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  );
}
