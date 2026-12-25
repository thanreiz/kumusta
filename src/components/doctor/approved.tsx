import { Icon, MoodFace } from "@/components/art";
import { Button, Card } from "@/components/ui";
import { Header } from "./header";
import { isMismatch } from "@/lib/mismatch";
import type { Shared } from "@/lib/payload";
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

const word = (tap: string) => tap[0].toUpperCase() + tap.slice(1);
const h2 = "text-sm font-semibold";
const ownWords = "In the patient's own words";

export function Approved({ approval, nested }: { approval: Approval; nested?: boolean }) {
  const byTime = [...approval.entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const byId = new Map(byTime.map((e) => [e.id, e]));
  const topic = approval.topicId ? byId.get(approval.topicId) : undefined;
  const mismatches = byTime.filter(isMismatch);
  const scores = approval.scores ?? [];
  // Too long for the side column on paper: print one column, with these words in two.
  // Each row also takes room for its face and date, counted as 60 characters.
  const sideText = (approval.about?.length ?? 0) + (topic?.line.length ?? 0) + mismatches.reduce((sum, e) => sum + e.line.length + 60, 0);
  const long = sideText > 700;
  const range = byTime.length ? ` Check-ins ${formatDay(byTime[0].at)} to ${formatDay(byTime.at(-1)!.at)}.` : "";

  return (
    <>
      <Header
        title="Before the consult"
        nested={nested}
        after={`${byTime.length} check-ins shared, ${approval.removedCount} withheld by the patient`}
        action={
          <Button variant="secondary" className="no-print inline-flex items-center gap-2" onClick={() => window.print()}>
            <Icon name="print" className="size-5" />
            Print
          </Button>
        }
      >
        <p className="text-xs text-muted">
          Approved by the patient {formatWhen(approval.at)}.{range}
        </p>
      </Header>

      <div
        data-long-print={long || undefined}
        className={`grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_330px] print:gap-2 ${long ? "print:block print:*:mb-2" : "print:grid-cols-[minmax(0,1fr)_15rem]"}`}
      >
        <Card label="Conversation starters">
          <h2 className="font-semibold">Conversation starters</h2>
          <ol className="mt-2 flex flex-col divide-y divide-line">
            {approval.starters.map((s, i) => (
              <li key={s.text} className="flex gap-3 py-4 print:py-2">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-lg leading-relaxed wrap-anywhere print:text-sm">{s.text}</p>
                  <details className="no-print group">
                    <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold text-accent-strong">
                      Why this?
                      <Icon name="chevron" className="size-4 group-open:rotate-90" />
                    </summary>
                    <ul className="flex flex-col gap-1 border-l-2 border-line pl-3 text-sm">
                      {s.sourceIds.map((id) => {
                        const e = byId.get(id);
                        return e ? <Source key={id} e={e} /> : null;
                      })}
                    </ul>
                  </details>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <div className="flex min-w-0 flex-col gap-3 print:gap-2">
          {approval.about ? (
            <Card label={ownWords}>
              <h2 className={h2}>{ownWords}</h2>
              <blockquote className="mt-2 whitespace-pre-line wrap-anywhere print:mt-1">“{approval.about}”</blockquote>
            </Card>
          ) : null}

          {topic ? (
            <section aria-label="What the patient wants to talk about" className="rounded-card bg-parol-soft p-4 print:border print:border-line print:p-2">
              <h2 className={`${h2} flex items-center gap-2`}>
                <Icon name="star" filled className="size-5 shrink-0 text-parol" />
                What the patient wants to talk about
              </h2>
              <p className="mt-2 wrap-anywhere">{topic.line ? `“${topic.line}”` : "no note"}</p>
              <p className="text-xs">
                {formatDay(topic.at)} · {topic.title} · tapped “{topic.tap}”
              </p>
            </section>
          ) : null}

          {mismatches.length ? (
            <Card label="Tap and words">
              <h2 className={h2}>Tap and words</h2>
              <ul className={`mt-2 flex flex-col gap-3 print:gap-1 ${long ? "print:block print:columns-2" : ""}`}>
                {mismatches.map((e) => (
                  <li key={e.id} className={`flex gap-3 ${long ? "print:mb-1" : ""}`}>
                    <span className="flex w-10 shrink-0 flex-col items-center text-xs font-semibold">
                      <MoodFace tap={e.tap} className="size-9 print:size-6" />
                      {word(e.tap)}
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block wrap-anywhere">“{e.line}”</span>
                      <span className="block text-xs text-muted">
                        {formatDay(e.at)} · {e.title}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {scores.length ? (
            <Card label="Depression questionnaire">
              <h2 className={h2}>PHQ-{scores[0].form}</h2>
              <dl className="mt-1 flex flex-wrap gap-x-8 gap-y-2">
                {scores.map((x, i) => (
                  <div key={x.id} className="flex flex-col-reverse">
                    <dt className="text-xs text-muted">
                      {i ? "Before that" : "Latest"}, {formatDay(x.at)}
                    </dt>
                    <dd className="font-heading text-2xl font-bold">
                      {x.total} <span className="text-sm font-medium text-muted">of {x.form * 3}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : null}
        </div>
      </div>

      <p className="text-xs text-muted">Written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.</p>
    </>
  );
}
