"use client";

import { useEffect } from "react";
import { Icon } from "@/components/icon";
import { Opens } from "@/components/opens";
import { CLOSED_KEY, fingerprint, useCare } from "@/lib/care";
import { isMismatch } from "@/lib/mismatch";
import { readFirst } from "@/lib/read-first";
import { PATIENT } from "@/lib/session-types";
import type { Approval } from "@/lib/state";
import { setStored } from "@/lib/store";
import { summarize } from "@/lib/summary";
import { formatDay, formatWhen } from "@/lib/time";
import { AfterConsult } from "./after-consult";
import { card } from "./card";
import { CheckIns, Row } from "./check-ins";
import { OwnWords } from "./own-words";
import { Paper } from "./paper";
import { ReadFirst } from "./read-first";
import { Starter } from "./starter";

const small = "text-sm font-semibold text-muted";

/** What stands out and one question to start with. Everything else opens when it is needed. */
export function Approved({ approval }: { approval: Approval }) {
  const { topicId, about } = approval;
  const newest = [...approval.entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const byId = new Map(newest.map((e) => [e.id, e]));
  const scores = approval.scores ?? [];
  const { title, lines } = summarize(newest);
  const [first, ...others] = approval.starters;
  const starred = first && topicId !== null && first.sourceIds.includes(topicId);
  const starter = { byId, topicId, approvalKey: fingerprint(approval) };
  const connected = Boolean(useCare()?.session);
  // Notes are here again, so a later absence is the patient's doing.
  useEffect(() => setStored(CLOSED_KEY, null), []);
  const range = newest.length ? ` Check-ins ${formatDay(newest.at(-1)!.at)} to ${formatDay(newest[0].at)}.` : "";
  const total = (x: (typeof scores)[number]) => `${x.total} of ${x.form * 3}`;

  return (
    <>
      <ReadFirst found={readFirst(approval)} />

      <div className={`no-print grid grid-cols-1 overflow-clip rounded-card bg-card shadow-soft ${first ? "wide:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" : ""}`}>
        <section aria-label="Summary" className="min-w-0 p-5 pb-2 wide:p-7 wide:pb-3">
          <p className={small}>In short</p>
          <h2 className="mt-1 mb-3 text-2xl wide:text-[2rem]">{title}</h2>
          {lines.map((l) => (
            <Opens
              key={l.before + l.after}
              label={
                <>
                  {l.before}
                  <strong className="font-semibold">{l.strong}</strong>
                  {l.after}
                </>
              }
            >
              <ul>
                {l.entries.map((e) => (
                  <Row key={e.id} e={e} topicId={topicId} />
                ))}
              </ul>
            </Opens>
          ))}
          {scores.length ? (
            <Opens
              label={
                <>
                  PHQ-{scores[0].form}: <strong className="font-semibold">{total(scores[0])}</strong>
                  {scores[1] ? `, before that ${total(scores[1])}` : null}
                </>
              }
            >
              <dl aria-label="Depression questionnaire" className="pb-3 text-[0.9375rem]">
                {scores.map((x) => (
                  <div key={x.id} className="flex justify-between gap-4 py-1">
                    <dt className="text-muted">{formatDay(x.at)}</dt>
                    <dd className="font-semibold">{total(x)}</dd>
                  </div>
                ))}
              </dl>
            </Opens>
          ) : null}
        </section>
        {first ? (
          <section aria-label="Conversation starters" className={`flex min-w-0 flex-col p-5 wide:p-7 ${starred ? "bg-gold-soft" : "bg-accent-soft"}`}>
            {starred ? (
              <h2 className="flex items-center gap-2 text-[0.9375rem] font-semibold text-accent-strong">
                <Icon name="star" filled className="size-5 text-accent" />
                {PATIENT} wants to talk about this
              </h2>
            ) : (
              <h2 className={small}>Start with this</h2>
            )}
            <Starter starter={first} index={0} lead {...starter} />
          </section>
        ) : null}
      </div>

      {about ? (
        <div className="no-print">
          <OwnWords text={about} />
        </div>
      ) : null}

      {newest.length ? (
        <div className={`no-print py-1! *:first:border-t-0 wide:px-7 ${card}`}>
          {others.length ? (
            <Opens className="font-semibold" label={others.length === 1 ? "1 more thing to ask" : `${others.length} more things to ask`}>
              <ol aria-label="More things to ask" className="grid grid-cols-1 gap-x-9 pb-2 wide:grid-cols-2">
                {others.map((s, i) => (
                  <li key={s.text} className="min-w-0 py-2">
                    <Starter starter={s} index={i + 1} {...starter} />
                  </li>
                ))}
              </ol>
            </Opens>
          ) : null}
          <Opens className="font-semibold" label={newest.length === 1 ? "The check-in" : `All ${newest.length} check-ins`}>
            <CheckIns entries={newest} topicId={topicId} approvedAt={approval.at} />
          </Opens>
        </div>
      ) : null}

      <AfterConsult connected={connected} />
      <Paper approval={approval} entries={newest} />

      <p className="text-sm text-muted print:text-xs">
        {newest.some(isMismatch) ? <span className="print:hidden">Marked words differ from the tap. </span> : null}
        Approved {formatWhen(approval.at)}.{range} Counted and written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.
      </p>
    </>
  );
}
