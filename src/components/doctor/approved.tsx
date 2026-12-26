"use client";

import { useEffect } from "react";
import { MoodFace } from "@/components/art";
import { Button, IconHeading } from "@/components/ui";
import { Garland } from "@/components/garland";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { Confirm } from "./finish";
import { Fold } from "./fold";
import { Header } from "./header";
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
const HUNG = 10;
const HUNG_NARROW = 6;
/** A card in the side column from 900 px. On a phone and on paper it is only a section. */
const card = "wide:rounded-card wide:bg-surface wide:p-5 wide:shadow-soft print:rounded-none print:bg-transparent print:p-0 print:shadow-none";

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
        after={{ full: `${byTime.length} check-ins shared, ${approval.removedCount} withheld`, short: `${byTime.length} shared, ${approval.removedCount} withheld` }}
        action={
          <button
            type="button"
            className="no-print inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-btn border-[1.5px] border-ring-night font-semibold hover:bg-night-raised max-wide:hidden wide:px-5"
            onClick={() => window.print()}
          >
            <Icon name="print" className="size-5" />
            Print
          </button>
        }
      />

      <div
        data-long-print={long || undefined}
        className={`grid max-w-6xl grid-cols-1 items-start gap-8 pt-2 wide:grid-cols-[minmax(0,1fr)_18rem] wide:grid-rows-[auto_1fr] min-[80rem]:max-w-7xl min-[80rem]:grid-cols-[minmax(0,1fr)_22rem] print:gap-x-6 print:gap-y-2 print:pt-3 ${
          long ? "print:block print:*:mb-2" : "print:grid-cols-[minmax(0,1fr)_15rem] print:grid-rows-[auto_1fr]"
        }`}
      >
        <section aria-label="Conversation starters" className="min-w-0 print:row-span-2">
          <IconHeading icon="talk" className="text-xl print:text-base">Conversation starters</IconHeading>
          <ol className="mt-3 flex flex-col">
            {approval.starters.map((s, i) => (
              <li
                key={s.text}
                className={`flex gap-3 pt-4 pb-2 print:border-line print:bg-transparent print:p-0 print:py-2 ${
                  i ? "border-line not-first:not-nth-2:border-t" : "rounded-card bg-parol-soft px-4"
                }`}
              >
                <span aria-hidden="true" className="w-5 shrink-0 font-heading text-xl leading-tight font-extrabold text-accent print:text-base">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`max-w-[65ch] wrap-anywhere print:text-sm ${i ? "text-lg" : "text-lg wide:text-xl"}`}>{s.text}</p>
                  <div className="no-print mt-3 flex flex-wrap items-center gap-x-4">
                  <Talked approvalKey={key} index={i} />
                  <details className="group open:basis-full">
                    <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-accent-strong [&::-webkit-details-marker]:hidden">
                      Why this?
                      <Icon name="chevron" className="size-4 group-open:rotate-90" />
                    </summary>
                    <ul className="flex flex-col gap-1 pb-3 text-sm">
                      {s.sourceIds.map((id) => {
                        const e = byId.get(id);
                        return e ? <Source key={id} e={e} /> : null;
                      })}
                    </ul>
                  </details>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className={`flex min-w-0 flex-col gap-8 wide:col-start-2 wide:row-span-2 wide:row-start-1 wide:gap-4 print:gap-2 ${approval.about || scores.length ? "" : "print:hidden"}`}>
          {approval.about ? (
            <section aria-label={ownWords} className={card}>
              <IconHeading icon="quote" className="text-lg print:text-sm">{ownWords}</IconHeading>
              <blockquote className="mt-2 whitespace-pre-line wrap-anywhere print:mt-1">“{approval.about}”</blockquote>
            </section>
          ) : null}
          {scores.length ? (
            <section aria-label="Depression questionnaire" className={card}>
              <IconHeading icon="clipboard" className="text-lg print:text-sm">PHQ-{scores[0].form}</IconHeading>
              <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 print:mt-1">
                {scores.map((x, i) => (
                  <div key={x.id} className="flex flex-col-reverse">
                    <dt className="text-sm text-muted">
                      {i ? "Before" : "Latest"}, {formatDay(x.at).replace(/^\w+, /, "")}
                    </dt>
                    <dd className="font-heading text-3xl font-extrabold wide:text-4xl print:text-base">
                      {x.total} <span className="font-sans text-sm font-normal text-muted">of {x.form * 3}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          <section aria-label="After the consult" className={`no-print ${card}`}>
            <h2 className="text-lg">After the consult</h2>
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
            aria-label="Shared check-ins"
            className={`@container/hung min-w-0 overflow-hidden print:[container-type:normal] rounded-card bg-surface shadow-soft wide:col-start-1 print:rounded-none print:shadow-none ${long ? "" : "print:col-start-2"} ${marked.length ? "" : "print:hidden"}`}
          >
            <div className="bg-night text-on-night print:bg-transparent print:text-ink">
              <h2 className="px-4 pt-4 pb-3 text-xl wide:px-6 print:p-0 print:text-sm">Shared check-ins</h2>
              {marked.length < byTime.length ? (
                <p className="hidden text-muted print:block">{`${marked.length} of ${byTime.length} are listed on paper: what the patient marked, and where tap and words differ.`}</p>
              ) : null}
              {byTime.length > HUNG_NARROW ? (
                <p className={`no-print -mt-2 px-4 pb-3 text-sm text-on-night-muted wide:px-6 ${byTime.length > HUNG ? "" : "@min-[28.5rem]/hung:hidden"}`}>
                  The latest <span className="@min-[28.5rem]/hung:hidden">{HUNG_NARROW}</span>
                  <span className="@max-[28.5rem]/hung:hidden">{HUNG}</span> hang here. All {byTime.length} are below.
                </p>
              ) : null}
              <Garland
                label="Latest check-ins, jump to one"
                narrow={HUNG_NARROW}
                items={byTime.slice(-HUNG).map((e) => ({
                  key: e.id,
                  href: `#shared-${e.id}`,
                  art: <MoodFace tap={e.tap} className="mb-1 size-7 wide:size-9" />,
                  top: formatDay(e.at).replace(/, \w+/, ""),
                  word: words[e.tap],
                  label: `${formatDay(e.at)}, ${e.title}, ${words[e.tap]}`,
                }))}
              />
            </div>
            <ol aria-label="All shared check-ins" className={`flex flex-col px-4 py-2 wide:px-6 print:p-0 ${long ? "print:block print:columns-2" : ""}`}>
              {byTime.toReversed().map((e) => {
                const tags = tagsOf(e);
                return (
                  <li
                    key={e.id}
                    id={`shared-${e.id}`}
                    className={`flex scroll-mt-4 gap-3 border-line py-3 not-first:border-t target:bg-parol-soft print:border-0 print:bg-transparent print:py-1 ${tags.length ? "" : "print:hidden"}`}
                  >
                    <span className="flex w-13 shrink-0 flex-col items-center text-xs font-semibold print:w-10">
                      <MoodFace tap={e.tap} className="size-9 print:size-6" />
                      {words[e.tap]}
                    </span>
                    <div className="min-w-0 flex-1 print:text-sm print:leading-snug">
                      {e.line ? <Fold text={`“${e.line}”`} /> : <p className="text-muted">No note</p>}
                      <p className="text-sm text-muted wrap-anywhere print:mr-2 print:inline print:text-xs">
                        {formatDay(e.at)}, {e.title}
                      </p>
                      {tags.map((tag) => (
                        <p key={tag} className="mt-1 mr-2 inline-block rounded-field bg-parol-soft px-2 text-sm print:mt-0 print:inline print:bg-transparent print:p-0 print:text-xs print:font-semibold">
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
