import { Button, Card } from "@/components/ui";
import { isMismatch } from "@/lib/mismatch";
import type { Shared } from "@/lib/payload";
import { total } from "@/lib/phq";
import type { Approval } from "@/lib/state";
import { formatDay, formatWhen } from "@/lib/time";

const Source = ({ e }: { e: Shared }) => (
  <li>
    <span className="text-muted">
      {formatDay(e.at)}, {e.title}, tapped “{e.tap}”:
    </span>{" "}
    {e.line || "no note"}
  </li>
);

export function Approved({ approval }: { approval: Approval }) {
  const byTime = [...approval.entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const byId = new Map(byTime.map((e) => [e.id, e]));
  const topic = approval.topicId ? byId.get(approval.topicId) : undefined;
  const mismatches = byTime.filter(isMismatch);
  const scores = approval.scores ?? [];
  const range = byTime.length ? ` Check-ins ${formatDay(byTime[0].at)} to ${formatDay(byTime.at(-1)!.at)}.` : "";

  return (
    <>
      <p className="text-sm text-muted">
        Approved by the patient {formatWhen(approval.at)}. {byTime.length} check-ins shared, {approval.removedCount} withheld by the patient.{range}
      </p>

      {topic ? (
        <Card label="What the patient wants to talk about" tone="marked">
          <h2 className="font-semibold">What the patient wants to talk about</h2>
          <ul className="mt-1 text-sm">
            <Source e={topic} />
          </ul>
        </Card>
      ) : null}

      <Card label="Conversation starters">
        <h2 className="font-semibold">Conversation starters</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm">
          {approval.starters.map((s) => (
            <li key={s.text}>
              {s.text}
              <details className="no-print">
                <summary className="min-h-11 cursor-pointer py-2 text-accent underline">Why this?</summary>
                <ul className="flex flex-col gap-1 border-l-2 border-line pl-3">
                  {s.sourceIds.map((id) => {
                    const e = byId.get(id);
                    return e ? <Source key={id} e={e} /> : null;
                  })}
                </ul>
              </details>
            </li>
          ))}
        </ol>
      </Card>

      {mismatches.length ? (
        <Card label="Tap and words">
          <h2 className="font-semibold">Tap and words</h2>
          <table className="mt-2 w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">When</th>
                <th className="py-1 pr-3 font-medium">Tapped</th>
                <th className="py-1 font-medium">Wrote</th>
              </tr>
            </thead>
            <tbody>
              {mismatches.map((e) => (
                <tr key={e.id} className="border-t border-line align-top">
                  <td className="py-1 pr-3">
                    {formatDay(e.at)}
                    <span className="block text-xs text-muted">{e.title}</span>
                  </td>
                  <td className="py-1 pr-3">{e.tap}</td>
                  <td className="py-1 wrap-anywhere">{e.line}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}

      {scores.length ? (
        <Card label="Depression questionnaire">
          <h2 className="font-semibold">PHQ-{scores[0].form}</h2>
          <p className="mt-1 text-sm">
            {scores.map((x, i) => `${i ? "Before that" : "Latest"}, ${formatDay(x.at)}: ${total(x)} of ${x.form * 3}`).join(". ")}.
          </p>
        </Card>
      ) : null}

      <p className="text-xs text-muted">Written from the patient’s own check-ins. Not a diagnosis. Names and places are replaced.</p>
      <Button variant="secondary" className="no-print self-start" onClick={() => window.print()}>
        Print
      </Button>
    </>
  );
}
