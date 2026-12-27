import { MoodFace } from "@/components/art";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { isMismatch } from "@/lib/mismatch";
import { isFound } from "@/lib/read-first";
import type { Shared } from "@/lib/payload";
import { PATIENT } from "@/lib/session-types";
import { formatDay } from "@/lib/time";
import { card } from "./card";
import { Fold } from "./fold";

/** Paper lists only these. */
export const isMarked = (e: Shared, topicId: string | null) => e.id === topicId || isMismatch(e) || isFound(e);

type Props = { entries: Shared[]; topicId: string | null; approvedAt: string; long: boolean };

const WEEK = 7 * 24 * 60 * 60 * 1000;

function Row({ e, topicId }: { e: Shared; topicId: string | null }) {
  const starred = e.id === topicId;
  const differs = isMismatch(e);
  const first = isFound(e);
  return (
    <li
      id={`shared-${e.id}`}
      className={`flex scroll-mt-4 break-inside-avoid gap-3 border-t border-line py-3 first:border-t-0 print:border-0 print:py-1 ${isMarked(e, topicId) ? "" : "print:hidden"}`}
    >
      <MoodFace tap={e.tap} className="size-10 print:size-6" />
      <div className="flex min-w-0 flex-1 flex-col items-start text-[0.9375rem] leading-snug print:block print:text-sm">
        <p className="-order-1 mb-0.5 text-[0.8125rem] wrap-anywhere text-muted print:mr-2 print:inline print:text-xs">
          <span className="sr-only">{words[e.tap]}, </span>
          {formatDay(e.at)} · {e.title}
        </p>
        {e.line ? <Fold tap={e.tap} text={e.line} /> : <p className="text-muted">No note</p>}
        {first ? (
          <p className="mt-1.5 inline-flex rounded-field border border-danger-line px-2.5 py-0.5 text-sm font-medium text-danger print:mr-2 print:border-0 print:p-0 print:text-xs print:font-semibold">Read first</p>
        ) : null}
        {starred ? (
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-field bg-gold-soft px-2.5 py-0.5 text-sm font-medium print:mr-2 print:bg-transparent print:p-0 print:text-xs print:font-semibold">
            <Icon name="star" filled className="size-4 text-accent print:hidden" />
            {PATIENT} wants to talk about this
          </p>
        ) : null}
        {differs ? <p className="sr-only print:not-sr-only print:mr-2 print:text-xs print:font-semibold">Tap and words differ</p> : null}
      </div>
    </li>
  );
}

/** Every shared check-in, newest first, in the last seven days before approval and before that. */
export function CheckIns({ entries, topicId, approvedAt, long }: Props) {
  const sorted = [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const recent = (e: Shared) => Date.parse(approvedAt) - Date.parse(e.at) < WEEK;
  const groups = [
    { name: "This past week", list: sorted.filter(recent) },
    { name: "Before that", list: sorted.filter((e) => !recent(e)) },
  ].filter((g) => g.list.length);
  const marked = entries.filter((e) => isMarked(e, topicId)).length;
  return (
    <section id="days" aria-label="All shared check-ins" className={`min-w-0 scroll-mt-4 ${card} ${marked ? "" : "print:hidden"}`}>
      <h2 className="text-lg print:text-sm">Every shared check-in</h2>
      {marked < entries.length ? (
        <p className="hidden text-muted print:block">{`${marked} of ${entries.length} are listed on paper: what ${PATIENT} marked, where tap and words differ${entries.some(isFound) ? ", and what to read first" : ""}.`}</p>
      ) : null}
      <div className={`mt-2 grid grid-cols-1 gap-x-9 min-[68.75rem]:grid-cols-2 min-[68.75rem]:items-start print:mt-0 print:block ${long ? "print:columns-2 print:gap-x-9" : ""}`}>
        {groups.map((g) => (
          <div key={g.name} className={g.list.some((e) => isMarked(e, topicId)) ? "" : "print:hidden"}>
            <h3 className="mt-3 text-base print:hidden">
              {g.name} <span className="ml-1 font-normal text-muted">{g.list.length}</span>
            </h3>
            <ol aria-label={g.name} className="mt-1 print:mt-0">
              {g.list.map((e) => (
                <Row key={e.id} e={e} topicId={topicId} />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
