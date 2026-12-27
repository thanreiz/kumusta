"use client";

import { useEffect, useState } from "react";
import { MoodFace } from "@/components/art";
import { Button, IconHeading } from "@/components/ui";
import { DayStrip } from "@/components/day-strip";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { Confirm } from "./finish";
import { Fold } from "./fold";
import { Header } from "./header";
import { CameUp, Initial, Who } from "./patient";
import { Talked } from "./talked";
import { CLOSED_KEY, finishConsult, fingerprint, useCare } from "@/lib/care";
import { setStored } from "@/lib/store";
import { isMismatch } from "@/lib/mismatch";
import type { Shared } from "@/lib/payload";
import { PATIENT } from "@/lib/session-types";
import type { Approval } from "@/lib/state";
import { formatDay, formatWhen } from "@/lib/time";

const Source = ({ e }: { e: Shared }) => (
  <li className="wrap-anywhere">
    <span className="text-muted">
      {formatDay(e.at)}, {e.title}, tapped “{e.tap}”:
    </span>{" "}
    {e.line || "no note"}
  </li>
);

const ownWords = "In the patient's own words";
const SHOWN = 10;
const SHOWN_NARROW = 6;
/** A grey card. Paper shows only its words. */
const card = "rounded-card bg-card p-5 print:rounded-none print:bg-transparent print:p-0";
/** The words a fixed-rule starter quotes, which are then shown large above the rest. */
const quoting = /(?: \(| but wrote |: )“([^”]+)”\)?/;
/** "Why this?" unfolds, where the browser can ease it. */
const unfold =
  "[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden motion-safe:[&::details-content]:[transition:height_300ms_var(--ease-out),content-visibility_300ms_allow-discrete] [&[open]::details-content]:h-auto [&::details-content]:basis-full";

/** Changes the address in place, so Back still leaves the page in one press. */
function Jump({ to, on, go, children }: { to: string; on: boolean; go: (to: string) => void; children: string }) {
  return (
    <a
      href={`#${to}`}
      aria-current={on ? "location" : undefined}
      className={`inline-flex min-h-11 min-w-11 items-center ${on ? "font-semibold text-accent" : "text-muted"}`}
      onClick={(e) => {
        e.preventDefault();
        window.location.replace(`#${to}`);
        go(to);
      }}
    >
      {children}
    </a>
  );
}

export function Approved({ approval, nested }: { approval: Approval; nested?: boolean }) {
  const byTime = [...approval.entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const byId = new Map(byTime.map((e) => [e.id, e]));
  const tagsOf = (e: Shared) => [
    ...(e.id === approval.topicId ? ["The patient wants to talk about this"] : []),
    ...(isMismatch(e) ? ["Tap and words differ"] : []),
  ];
  const marked = byTime.filter((e) => tagsOf(e).length);
  const scores = approval.scores ?? [];
  const key = fingerprint(approval);
  const connected = Boolean(useCare()?.session);
  const [at, setAt] = useState("starters");
  // Notes are here again, so a later absence is the patient's doing.
  useEffect(() => setStored(CLOSED_KEY, null), []);
  // Too long for the side column on paper: print one column, with the check-ins in two.
  // Each row also takes room for its face and date, counted as 60 characters.
  const sideText = (approval.about?.length ?? 0) + marked.reduce((sum, e) => sum + e.line.length + 60, 0);
  const long = sideText > 700;
  const range = byTime.length ? ` Check-ins ${formatDay(byTime[0].at)} to ${formatDay(byTime.at(-1)!.at)}.` : "";

  return (
    <>
      <Header
        title="Before the consult"
        nested={nested}
        bare
        action={
          <button
            type="button"
            className="no-print inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-btn bg-card font-semibold text-accent-strong hover:bg-accent-soft max-wide:hidden wide:px-5"
            onClick={() => window.print()}
          >
            <Icon name="print" className="size-5" />
            Print
          </button>
        }
      />

      {/* A computer has all this in the green panel. */}
      <div className={`rises flex flex-col gap-4 [--at:100ms] ${nested ? "" : "wide:hidden print:flex!"}`}>
        <div className="flex items-center gap-4">
          <Initial />
          <Who approval={approval} quiet="text-muted" time="text-accent print:text-ink" />
        </div>
        <CameUp approval={approval} pill="bg-deep text-on-deep" />
        <nav aria-label="On this page" className="no-print flex gap-6">
          <Jump to="starters" on={at === "starters"} go={setAt}>Questions</Jump>
          {byTime.length ? <Jump to="days" on={at === "days"} go={setAt}>Check-ins</Jump> : null}
          {scores.length ? <Jump to="totals" on={at === "totals"} go={setAt}>{`PHQ-${scores[0].form}`}</Jump> : null}
        </nav>
      </div>

      <div
        data-long-print={long || undefined}
        className={`grid max-w-6xl grid-cols-1 items-start gap-6 min-[68.75rem]:grid-cols-[minmax(0,1fr)_17rem] min-[80rem]:max-w-7xl min-[80rem]:grid-cols-[minmax(0,1fr)_22rem] print:gap-x-6 print:gap-y-2 print:pt-3 ${
          long ? "print:block print:*:mb-2" : "print:grid-cols-[minmax(0,1fr)_15rem] print:grid-rows-[auto_1fr]"
        }`}
      >
        <section id="starters" aria-label="Conversation starters" className="min-w-0 scroll-mt-4 print:row-span-2">
          <IconHeading icon="talk" className="text-xl print:text-base">Conversation starters</IconHeading>
          <ol className="slides mt-3 flex flex-col gap-3 [--at:250ms] print:mt-1 print:gap-0">
            {approval.starters.map((s, i) => {
              const quote = s.text.match(quoting);
              const picked = !i && approval.topicId !== null && s.sourceIds.includes(approval.topicId);
              return (
                <li
                  key={s.text}
                  className={`flex gap-3 rounded-card p-4 wide:p-5 print:rounded-none print:bg-transparent print:p-0 print:py-2 ${picked ? "bg-gold-soft" : "bg-card"}`}
                >
                  <span aria-hidden="true" className="hidden shrink-0 font-semibold print:block">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    {quote ? (
                      <>
                        <div className="max-w-[65ch] wrap-anywhere print:hidden">
                          <p className="text-xl font-semibold">“{quote[1]}”</p>
                          <p className="mt-2 text-muted">{s.text.replace(quote[0], "")}</p>
                        </div>
                        {/* Paper has the sentence as it was written. */}
                        <p className="hidden text-sm wrap-anywhere print:block">{s.text}</p>
                      </>
                    ) : (
                      <p className="max-w-[65ch] text-xl font-semibold wrap-anywhere print:text-sm print:font-normal">{s.text}</p>
                    )}
                    <div className="no-print mt-2 flex flex-wrap items-center gap-x-5">
                      <Talked approvalKey={key} index={i} />
                      <details className={`group contents ${unfold}`}>
                        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-accent-strong [&::-webkit-details-marker]:hidden">
                          Why this?
                          <Icon name="chevron" className="size-4 transition-transform group-open:rotate-90" />
                        </summary>
                        <ul className="flex flex-col gap-1 pb-1 text-sm">
                          {s.sourceIds.map((id) => {
                            const e = byId.get(id);
                            return e ? <Source key={id} e={e} /> : null;
                          })}
                        </ul>
                      </details>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <div className={`slides flex min-w-0 flex-col gap-4 [--at:400ms] print:gap-2 ${approval.about || scores.length ? "" : "print:hidden"}`}>
          {scores.length ? (
            <section id="totals" aria-label="Depression questionnaire" className={`scroll-mt-4 ${card}`}>
              <IconHeading icon="clipboard" className="text-xl print:text-sm">PHQ-{scores[0].form}</IconHeading>
              <dl className="mt-2 flex flex-col print:mt-1 print:flex-row print:gap-8">
                {scores.map((x, i) => (
                  <div key={x.id} className="flex flex-wrap items-baseline justify-between gap-x-3 border-line py-3 not-first:border-t print:flex-col-reverse print:py-0 print:not-first:border-0">
                    <dt className="text-sm text-muted">
                      {i ? "Before" : "Latest"}, {formatDay(x.at).replace(/^\w+, /, "")}
                    </dt>
                    <dd className="font-medium print:text-base">
                      {x.total} <span className="text-sm font-normal text-muted">of {x.form * 3}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {approval.about ? (
            <section aria-label={ownWords} className={card}>
              <IconHeading icon="quote" className="text-xl print:text-sm">{ownWords}</IconHeading>
              <blockquote className="mt-2 whitespace-pre-line wrap-anywhere print:mt-1">“{approval.about}”</blockquote>
            </section>
          ) : null}
          <section aria-label="After the consult" className={`no-print ${card}`}>
            <h2 className="text-xl">After the consult</h2>
            <p className="mt-2 mb-3 text-sm">{connected ? `Deletes ${PATIENT}'s shared notes from our server.` : `Removes ${PATIENT}'s shared notes from this page.`}</p>
            <Confirm action="Finish consult" question={`Delete ${PATIENT}'s shared notes${connected ? " and this session's staff log" : ""}? This cannot be undone.`} run={finishConsult} />
            {/* On a phone the header has no room for it. */}
            <Button variant="quiet" className="mt-1 w-full wide:hidden" onClick={() => window.print()}>
              <Icon name="print" className="size-5" />
              Print this page
            </Button>
          </section>
        </div>

        {byTime.length ? (
          <section
            id="days"
            aria-label="Shared check-ins"
            className={`min-w-0 scroll-mt-4 min-[68.75rem]:col-span-2 print:col-span-1 ${long ? "" : "print:col-start-2"} ${marked.length ? "" : "print:hidden"}`}
          >
            <h2 className="text-xl print:text-sm">Shared check-ins</h2>
            {marked.length < byTime.length ? (
              <p className="hidden text-muted print:block">{`${marked.length} of ${byTime.length} are listed on paper: what the patient marked, and where tap and words differ.`}</p>
            ) : null}
            <div className="no-print mt-3 rounded-card bg-card px-2.5 py-2">
              <div className="@container/days">
                {byTime.length > SHOWN_NARROW ? (
                  <p className={`px-1.5 pt-1 pb-2 text-sm text-muted ${byTime.length > SHOWN ? "" : "@min-[28.5rem]/days:hidden"}`}>
                    The latest <span className="@min-[28.5rem]/days:hidden">{SHOWN_NARROW}</span>
                    <span className="@max-[28.5rem]/days:hidden">{SHOWN}</span> are here. All {byTime.length} are below.
                  </p>
                ) : null}
                <DayStrip
                  label="Latest check-ins, jump to one"
                  narrow={SHOWN_NARROW}
                  className="gap-0! [&_span.bg-card]:bg-surface"
                  items={byTime.slice(-SHOWN).map((e) => ({
                    key: e.id,
                    href: `#shared-${e.id}`,
                    tap: e.tap,
                    date: formatDay(e.at).match(/\d+/)![0],
                    name: formatDay(e.at).slice(0, 3),
                    label: `${formatDay(e.at)}, ${e.title}, ${words[e.tap]}`,
                  }))}
                />
              </div>
            </div>
            <ol aria-label="All shared check-ins" className={`mt-3 gap-x-3 min-[68.75rem]:columns-2 print:mt-0 ${long ? "print:columns-2" : "print:columns-1"}`}>
              {byTime.toReversed().map((e) => {
                const tags = tagsOf(e);
                return (
                  <li
                    key={e.id}
                    id={`shared-${e.id}`}
                    className={`mb-3 flex scroll-mt-4 break-inside-avoid gap-3 rounded-card bg-card p-4 transition-colors target:bg-gold-soft print:mb-0 print:rounded-none print:bg-transparent print:p-0 print:py-1 ${tags.length ? "" : "print:hidden"}`}
                  >
                    <span className="flex w-13 shrink-0 flex-col items-center text-xs font-semibold print:w-10">
                      <MoodFace tap={e.tap} className="size-9 print:size-6" />
                      {words[e.tap]}
                    </span>
                    {/* The day and event lead on a screen, and follow the words on paper. */}
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-1 print:block print:text-sm print:leading-snug">
                      {e.line ? <Fold text={`“${e.line}”`} /> : <p className="text-muted">No note</p>}
                      <p className="-order-1 text-sm font-semibold wrap-anywhere print:mr-2 print:inline print:text-xs print:font-normal print:text-muted">
                        {formatDay(e.at)}, {e.title}
                      </p>
                      {tags.map((tag) => (
                        <p key={tag} className="rounded-field bg-gold-soft px-2 text-sm print:mr-2 print:inline print:bg-transparent print:p-0 print:text-xs print:font-semibold">
                          {tag}
                        </p>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}
      </div>

      <p className="text-sm text-muted print:text-xs">Approved {formatWhen(approval.at)}.{range} Written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.</p>
    </>
  );
}
