"use client";

import { useEffect, useState } from "react";
import { MoodFace } from "@/components/art";
import { Button, IconHeading } from "@/components/ui";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { Confirm } from "./finish";
import { Differs, Fold } from "./fold";
import { Header } from "./header";
import { CameUp, Initial, Who } from "./patient";
import { Talked } from "./talked";
import { TwoWeeks } from "./two-weeks";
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

const DIFFER = "Tap and words differ";
const ownWords = "In the patient's own words";
/** A white card. Paper shows only its words. */
const card = "rounded-card bg-card p-5 print:rounded-none print:bg-transparent print:p-0";
/** The words a fixed-rule starter quotes, which are then shown large above the rest. */
const quoting = /(?: \(| but (?:said|wrote) |: )“([^”]+)”\)?/;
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
    ...(isMismatch(e) ? [DIFFER] : []),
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
            className="no-print inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-btn bg-surface font-semibold text-accent hover:bg-accent-soft max-wide:hidden wide:px-5"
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
        className={`grid max-w-7xl grid-cols-1 gap-4 min-[68.75rem]:grid-cols-[minmax(0,1fr)_20rem] min-[80rem]:grid-cols-[minmax(0,1fr)_23rem] print:items-start print:gap-x-6 print:gap-y-2 print:pt-3 ${
          long ? "print:block print:*:mb-2" : "print:grid-cols-[minmax(0,1fr)_15rem] print:grid-rows-[auto_1fr]"
        }`}
      >
        <section id="starters" aria-label="Conversation starters" className="flex min-w-0 scroll-mt-4 flex-col print:row-span-2 print:block">
          <h2 className="sr-only print:not-sr-only print:text-base">Conversation starters</h2>
          <ol className="slides grid flex-1 grid-cols-1 gap-3.5 [--at:250ms] min-[68.75rem]:grid-cols-2 print:mt-1 print:block">
            {approval.starters.map((s, i) => {
              const quote = s.text.match(quoting);
              const e = byId.get(s.sourceIds[0]);
              // Only words from that very check-in get its face.
              const own = !i && quote && e?.line.startsWith(quote[1].replace(/…$/, "")) ? e : undefined;
              const picked = !i && approval.topicId !== null && s.sourceIds.includes(approval.topicId);
              return (
                <li
                  key={s.text}
                  className={`flex gap-3 rounded-card p-5 pb-2 shadow-soft print:rounded-none print:bg-transparent print:p-0 print:py-2 print:shadow-none ${i ? "" : "min-[68.75rem]:col-span-2 wide:px-6.5 wide:pt-6"} ${picked ? "bg-gold-soft" : "bg-card"}`}
                >
                  <span aria-hidden="true" className="hidden shrink-0 font-semibold print:block">
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col print:block">
                    {quote ? (
                      <>
                        <div className="max-w-[65ch] wrap-anywhere print:hidden">
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                            {own ? (
                              <span className="flex flex-col items-center gap-1 text-sm font-semibold">
                                <MoodFace tap={own.tap} className="size-15" />
                                {words[own.tap]}
                              </span>
                            ) : null}
                            <p className={`min-w-0 flex-1 basis-48 leading-snug ${i ? "text-lg font-medium" : "text-2xl font-bold tracking-[-0.015em] wide:text-[1.875rem]"}`}>
                              “{e ? <Differs tap={e.tap} line={quote[1]} on={picked} /> : quote[1]}”
                            </p>
                          </div>
                          <p className="mt-3 text-[0.9375rem] text-muted">{s.text.replace(quote[0], "")}</p>
                        </div>
                        {/* Paper has the sentence as it was written. */}
                        <p className="hidden text-sm wrap-anywhere print:block">{s.text}</p>
                      </>
                    ) : (
                      <p className="max-w-[65ch] text-lg leading-snug font-medium wrap-anywhere print:text-sm print:font-normal">{s.text}</p>
                    )}
                    <div className="no-print mt-auto flex flex-wrap items-center gap-x-5 pt-2">
                      <Talked approvalKey={key} index={i} />
                      <details className={`group contents ${unfold}`}>
                        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-accent-strong [&::-webkit-details-marker]:hidden">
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

        <div className={`slides flex min-w-0 flex-col gap-3.5 [--at:400ms] print:gap-2 ${approval.about || scores.length ? "" : "print:hidden"}`}>
          {byTime.length ? <TwoWeeks entries={byTime} className={card} /> : null}
          {scores.length ? (
            <section id="totals" aria-label="Depression questionnaire" className={`flex scroll-mt-4 flex-wrap items-center justify-between gap-x-4 gap-y-2 print:block ${card}`}>
              <h2 className="print:text-sm">PHQ-{scores[0].form}</h2>
              <dl className="flex flex-row-reverse gap-6 print:mt-1 print:flex-row print:gap-8">
                {scores.map((x, i) => (
                  <div key={x.id} className="flex flex-col-reverse text-right print:text-left">
                    <dt className="text-sm text-muted">
                      <span className="sr-only print:not-sr-only">{i ? "Before, " : "Latest, "}</span>
                      {formatDay(x.at).replace(/^\w+, /, "")}
                    </dt>
                    <dd className="text-[1.625rem] leading-8 font-bold print:text-base">
                      {x.total} <span className="text-sm font-normal text-muted">of {x.form * 3}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {approval.about ? (
            <section aria-label={ownWords} className={card}>
              <IconHeading icon="quote" className="print:text-sm">{ownWords}</IconHeading>
              <blockquote className="mt-2 whitespace-pre-line wrap-anywhere print:mt-1">“{approval.about}”</blockquote>
            </section>
          ) : null}
          <section aria-label="After the consult" className="no-print flex flex-1 flex-col justify-center rounded-card bg-accent-soft p-5">
            <h2 className="sr-only">After the consult</h2>
            <p className="mb-3 text-[0.9375rem]">{connected ? `Deletes ${PATIENT}'s shared notes from our server.` : `Removes ${PATIENT}'s shared notes from this page.`}</p>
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
            className={`min-w-0 scroll-mt-4 ${card} pb-2! min-[68.75rem]:col-span-2 print:col-span-1 print:pb-0! ${long ? "" : "print:col-start-2"} ${marked.length ? "" : "print:hidden"}`}
          >
            <h2 className="print:text-sm">Every shared check-in</h2>
            {marked.length < byTime.length ? (
              <p className="hidden text-muted print:block">{`${marked.length} of ${byTime.length} are listed on paper: what the patient marked, and where tap and words differ.`}</p>
            ) : null}
            <ol aria-label="All shared check-ins" className={`mt-2 gap-x-9 min-[68.75rem]:columns-2 print:mt-0 ${long ? "print:columns-2" : "print:columns-1"}`}>
              {byTime.toReversed().map((e) => {
                const tags = tagsOf(e);
                return (
                  <li
                    key={e.id}
                    id={`shared-${e.id}`}
                    className={`flex scroll-mt-4 break-inside-avoid gap-3 border-t border-line py-2.5 print:border-0 print:py-1 ${tags.length ? "" : "print:hidden"}`}
                  >
                    <MoodFace tap={e.tap} className="size-8 print:size-6" />
                    {/* The word, day and event lead on a screen, and follow the words on paper. */}
                    <div className="flex min-w-0 flex-1 flex-col items-start text-[0.9375rem] leading-snug print:block print:text-sm">
                      {e.line ? <Fold tap={e.tap} text={e.line} /> : <p className="text-muted">No note</p>}
                      <p className="-order-1 mb-0.5 text-xs wrap-anywhere text-muted print:mr-2 print:inline">
                        {words[e.tap]}, {formatDay(e.at)}, {e.title}
                      </p>
                      {tags.map((tag) => (
                        <p
                          key={tag}
                          // The mark in the line says this one on a screen.
                          className={`print:mr-2 print:inline print:bg-transparent print:p-0 print:text-xs print:font-semibold ${tag === DIFFER ? "sr-only print:not-sr-only" : "mt-1 rounded-field bg-accent-soft px-2 text-sm"}`}
                        >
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

      <p className="text-sm text-muted print:text-xs">{marked.some(isMismatch) ? <span className="print:hidden">Marked words differ from the tap. </span> : null}
        Approved {formatWhen(approval.at)}.{range} Written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.</p>
    </>
  );
}
