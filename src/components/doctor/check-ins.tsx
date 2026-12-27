import { MoodFace } from "@/components/art";
import { EntryText } from "@/components/entry-row";
import { Icon } from "@/components/icon";
import { words } from "@/components/week-strip";
import { isMismatch } from "@/lib/mismatch";
import { isFound } from "@/lib/read-first";
import type { Shared } from "@/lib/payload";
import { PATIENT } from "@/lib/session-types";
import { Fold } from "./fold";

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** One shared check-in: its face, event and day, every word of it, and why it stands out. */
export function Row({ e, topicId, on }: { e: Shared; topicId: string | null; on?: boolean }) {
  return (
    <li className="flex gap-3 border-t border-line py-3 first:border-t-0">
      <MoodFace tap={e.tap} className="size-10" />
      <div className="flex min-w-0 flex-1 text-[0.9375rem] leading-snug">
        <EntryText
          title={
            <p className="font-semibold">
              <span className="sr-only">{words[e.tap]}, </span>
              {e.title}
            </p>
          }
          at={e.at}
        >
          <div className="flex flex-col items-start">
            {e.line ? <Fold tap={e.tap} text={e.line} on={on} /> : <p className="text-muted">No note</p>}
            {isFound(e) ? <p className="mt-1.5 inline-flex rounded-field border border-danger-line px-2.5 py-0.5 text-sm font-medium text-danger">Read first</p> : null}
            {e.id === topicId ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-field bg-gold-soft px-2.5 py-0.5 text-sm font-medium">
                <Icon name="star" filled className="size-4 text-accent" />
                {PATIENT} wants to talk about this
              </p>
            ) : null}
            {isMismatch(e) ? <p className="sr-only">Tap and words differ</p> : null}
          </div>
        </EntryText>
      </div>
    </li>
  );
}

/** Every shared check-in, newest first, in the last seven days before approval and before that. */
export function CheckIns({ entries, topicId, approvedAt }: { entries: Shared[]; topicId: string | null; approvedAt: string }) {
  const recent = (e: Shared) => Date.parse(approvedAt) - Date.parse(e.at) < WEEK;
  const groups = [
    { name: "This past week", list: entries.filter(recent) },
    { name: "Before that", list: entries.filter((e) => !recent(e)) },
  ].filter((g) => g.list.length);
  return (
    <section aria-label="All shared check-ins" className="grid grid-cols-1 gap-x-9 gap-y-3 pb-3 min-[68.75rem]:grid-cols-2 min-[68.75rem]:items-start">
      {groups.map((g) => (
        <div key={g.name}>
          <h3 className="text-base">
            {g.name} <span className="ml-1 font-normal text-muted">{g.list.length}</span>
          </h3>
          <ol aria-label={g.name}>
            {g.list.map((e) => (
              <Row key={e.id} e={e} topicId={topicId} />
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
