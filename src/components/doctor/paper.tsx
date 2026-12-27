import { isMismatch } from "@/lib/mismatch";
import { isFound } from "@/lib/read-first";
import type { Shared } from "@/lib/payload";
import { PATIENT } from "@/lib/session-types";
import type { Approval } from "@/lib/state";
import { formatDay } from "@/lib/time";
import { MoodFace } from "@/components/art";
import { words } from "@/components/week-strip";
import { OwnWords } from "./own-words";

const tag = "mr-2 text-xs font-semibold";

/** The page on paper: everything open, with only the check-ins that stand out. The screen never shows it. */
export function Paper({ approval, entries }: { approval: Approval; entries: Shared[] }) {
  const { about, topicId, starters } = approval;
  const scores = approval.scores ?? [];
  const marked = entries.filter((e) => e.id === topicId || isMismatch(e) || isFound(e));
  // Too long for the side column: one column, with the check-ins in two.
  // Each row also takes room for its face and date, counted as 60 characters.
  const long = (about?.length ?? 0) + marked.reduce((sum, e) => sum + e.line.length + 60, 0) > 700;
  return (
    <div
      data-long-print={long || undefined}
      className={`hidden pt-3 ${long ? "print:block *:mb-2" : "items-start gap-x-6 print:grid print:grid-cols-[minmax(0,1fr)_15rem]"}`}
    >
      <section aria-label="Conversation starters">
        <h2 className="text-base">Conversation starters</h2>
        <ol className="mt-1">
          {starters.map((s, i) => (
            <li key={s.text} className="flex gap-3 py-2 text-sm wrap-anywhere">
              <span className="font-semibold">{i + 1}</span>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="flex min-w-0 flex-col gap-2">
        {about ? <OwnWords text={about} /> : null}
        {scores.length ? (
          <section aria-label="Depression questionnaire">
            <h2 className="text-sm">PHQ-{scores[0].form}</h2>
            <dl className="mt-1 flex gap-8">
              {scores.map((x, i) => (
                <div key={x.id}>
                  <dt className="text-muted">
                    {i ? "Before, " : "Latest, "}
                    {formatDay(x.at).replace(/^\w+, /, "")}
                  </dt>
                  <dd className="text-base font-bold">
                    {x.total} <span className="text-sm font-normal text-muted">of {x.form * 3}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        {marked.length ? (
          <section aria-label="All shared check-ins">
            <h2 className="text-sm">Every shared check-in</h2>
            {marked.length < entries.length ? (
              <p className="text-muted">{`${marked.length} of ${entries.length} are listed on paper: what ${PATIENT} marked, where tap and words differ${entries.some(isFound) ? ", and what to read first" : ""}.`}</p>
            ) : null}
            <ol className={long ? "columns-2 gap-x-9" : ""}>
              {marked.map((e) => (
                <li key={e.id} className="flex gap-3 py-1 text-sm leading-snug">
                  <MoodFace tap={e.tap} className="size-6" />
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="text-xs">
                      <span className="sr-only">{words[e.tap]}, </span>
                      <span className="font-semibold">{e.title}</span> · {formatDay(e.at)}
                    </p>
                    <p>{e.line || "No note"}</p>
                    {isFound(e) ? <span className={tag}>Read first</span> : null}
                    {e.id === topicId ? <span className={tag}>{PATIENT} wants to talk about this</span> : null}
                    {isMismatch(e) ? <span className={tag}>Tap and words differ</span> : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </div>
  );
}
