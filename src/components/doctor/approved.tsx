"use client";

import { useEffect } from "react";
import { MoodFace } from "@/components/art";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { AfterConsult } from "./after-consult";
import { CheckIns, isMarked } from "./check-ins";
import { Differs } from "./fold";
import { OwnWords } from "./own-words";
import { PhqTotals } from "./phq-totals";
import { ReadFirst } from "./read-first";
import { Talked, useTalked } from "./talked";
import { TwoWeeks } from "./two-weeks";
import { CLOSED_KEY, fingerprint, useCare } from "@/lib/care";
import { isMismatch } from "@/lib/mismatch";
import { readFirst } from "@/lib/read-first";
import type { Shared } from "@/lib/payload";
import { setStored } from "@/lib/store";
import type { Approval } from "@/lib/state";
import { formatDay, formatWhen } from "@/lib/time";

/** The words a fixed-rule starter quotes, which are then shown large above the rest. */
const quoting = /(?: \(| but (?:said|wrote) |: )“([^”]+)”\)?/;
/** The last sentence of a starter is the question. */
const lastSentence = /^([\s\S]*[.?!])\s+([^.?!]*[.?!])$/;
/** "Why this?" unfolds, where the browser can ease it. */
const unfold =
  "[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden motion-safe:[&::details-content]:[transition:height_300ms_var(--ease-out),content-visibility_300ms_allow-discrete] [&[open]::details-content]:h-auto [&::details-content]:basis-full";

const when = (e: Shared) => `${formatDay(e.at)} · ${e.title}`;

function Source({ e }: { e: Shared }) {
  return (
    <li className="flex gap-3 wrap-anywhere">
      <MoodFace tap={e.tap} className="size-8 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {words[e.tap]}, {when(e)}
        </p>
        <p>{e.line ? <Differs tap={e.tap} line={e.line} /> : "No note"}</p>
      </div>
    </li>
  );
}

export function Approved({ approval }: { approval: Approval }) {
  const byTime = [...approval.entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const byId = new Map(byTime.map((e) => [e.id, e]));
  const marked = byTime.filter((e) => isMarked(e, approval.topicId));
  const found = readFirst(approval);
  const scores = approval.scores ?? [];
  const key = fingerprint(approval);
  const talked = useTalked(key);
  const connected = Boolean(useCare()?.session);
  // Notes are here again, so a later absence is the patient's doing.
  useEffect(() => setStored(CLOSED_KEY, null), []);
  // Too long for the side column on paper: print one column, with the check-ins in two.
  // Each row also takes room for its face and date, counted as 60 characters.
  const sideText = (approval.about?.length ?? 0) + marked.reduce((sum, e) => sum + e.line.length + 60, 0);
  const long = sideText > 700;
  const range = byTime.length ? ` Check-ins ${formatDay(byTime[0].at)} to ${formatDay(byTime.at(-1)!.at)}.` : "";
  const hasSide = Boolean(approval.about || scores.length);

  return (
    <>
      <ReadFirst found={found} />
      <div
        data-long-print={long || undefined}
        className={`grid grid-cols-1 gap-4 wide:grid-cols-[minmax(0,1fr)_23rem] print:items-start print:gap-x-6 print:gap-y-2 print:pt-3 ${
          long ? "print:block print:*:mb-2" : "print:grid-cols-[minmax(0,1fr)_15rem] print:grid-rows-[auto_1fr]"
        }`}
      >
        <section
          id="starters"
          aria-label="Conversation starters"
          className="flex min-w-0 flex-col print:col-start-1 print:row-span-2 print:row-start-1 print:block"
        >
          <h2 className="sr-only print:not-sr-only print:text-base">Conversation starters</h2>
          <ol className="slides grid flex-1 auto-rows-min grid-cols-1 gap-3.5 [--at:250ms] min-[75rem]:grid-cols-2 print:mt-1 print:block">
            {approval.starters.map((s, i) => {
              const quote = s.text.match(quoting);
              const e = byId.get(s.sourceIds[0]);
              // Only words from that very check-in get its face.
              const own = quote && e?.line.startsWith(quote[1].replace(/…$/, "")) ? e : undefined;
              const picked = !i && approval.topicId !== null && s.sourceIds.includes(approval.topicId);
              const done = talked.includes(i);
              const rest = quote ? s.text.replace(quote[0], "") : s.text;
              const split = rest.match(lastSentence);
              const context = split?.[1] ?? "";
              const question = split?.[2] ?? rest;
              const flat = done || picked;
              return (
                <li
                  key={s.text}
                  className={`flex gap-3 rounded-card p-5 pb-2 print:rounded-none print:bg-transparent print:p-0 print:py-2 print:shadow-none wide:px-6 ${i ? "" : "min-[75rem]:col-span-2 wide:pt-6"} ${
                    done ? "bg-accent-soft" : `shadow-soft ${picked ? "bg-gold-soft" : "bg-card"}`
                  }`}
                >
                  <span aria-hidden="true" className="hidden shrink-0 font-semibold print:block">
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col print:block">
                    <div className="max-w-[65ch] wrap-anywhere print:hidden">
                      {own || picked ? (
                        <div className="mb-2 flex items-center gap-3">
                          {own ? <MoodFace tap={own.tap} className="size-8 shrink-0" /> : null}
                          <p className="min-w-0 text-sm text-muted">
                            {own ? (
                              <>
                                <span className="font-semibold text-ink">{words[own.tap]}</span> · {when(own)}
                              </>
                            ) : null}
                          </p>
                          {picked ? <Icon name="star" filled className="ml-auto size-6 shrink-0 text-gold" /> : null}
                        </div>
                      ) : null}
                      {quote ? (
                        <p className={`leading-snug ${i ? "text-lg font-medium" : "text-2xl font-bold tracking-[-0.015em] wide:text-[1.75rem]"}`}>
                          “{e ? <Differs tap={e.tap} line={quote[1]} on={flat} /> : quote[1]}”
                        </p>
                      ) : null}
                      {context ? <p className="mt-3 text-[0.9375rem] text-muted">{context}</p> : null}
                      <p className={`${quote ? "mt-2" : ""} text-lg leading-snug font-semibold`}>{question}</p>
                    </div>
                    {/* Paper has the sentence as it was written. */}
                    <p className="hidden text-sm wrap-anywhere print:block">{s.text}</p>
                    <div className="no-print mt-auto flex flex-wrap items-center gap-x-5 pt-2">
                      <Talked approvalKey={key} index={i} />
                      <details className={`group contents ${unfold}`}>
                        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-accent-strong [&::-webkit-details-marker]:hidden">
                          Why this?
                          <Icon name="chevron" className="size-4 transition-transform group-open:rotate-90" />
                        </summary>
                        <ul className="flex flex-col gap-3 pt-1 pb-3 text-[0.9375rem]">
                          {s.sourceIds.map((id) => {
                            const src = byId.get(id);
                            return src ? <Source key={id} e={src} /> : null;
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

        <div className={`slides flex min-w-0 flex-col gap-4 [--at:400ms] print:col-start-2 print:row-start-1 print:gap-2 ${hasSide ? "" : "print:hidden"}`}>
          {approval.about ? <OwnWords text={approval.about} /> : null}
          {byTime.length ? <TwoWeeks entries={byTime} /> : null}
          {scores.length ? <PhqTotals scores={scores} /> : null}
        </div>

        {byTime.length ? (
          <div className={`min-w-0 wide:col-span-2 print:col-span-1 print:row-start-auto ${long ? "" : "print:col-start-2 print:row-start-2"} ${marked.length ? "" : "print:hidden"}`}>
            <CheckIns entries={byTime} topicId={approval.topicId} approvedAt={approval.at} long={long} />
          </div>
        ) : null}

        <div className="no-print min-w-0 wide:col-span-2">
          <AfterConsult connected={connected} />
        </div>
      </div>

      <p className="text-sm text-muted print:text-xs">
        {marked.some(isMismatch) ? <span className="print:hidden">Marked words differ from the tap. </span> : null}
        Approved {formatWhen(approval.at)}.{range} Written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.
      </p>
    </>
  );
}
