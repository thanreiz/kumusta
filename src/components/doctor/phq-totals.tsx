import { formatDay } from "@/lib/time";
import type { Approval } from "@/lib/state";
import { card } from "./card";

/** The questionnaire totals, latest first. Numbers only: no reading of them. */
export function PhqTotals({ scores }: { scores: NonNullable<Approval["scores"]> }) {
  return (
    <section id="totals" aria-label="Depression questionnaire" className={card}>
      <h2 className="text-base print:text-sm">PHQ-{scores[0].form}</h2>
      <dl className="mt-2 flex flex-col print:mt-1 print:flex-row print:gap-8">
        {scores.map((x, i) => (
          <div key={x.id} className="flex items-baseline justify-between gap-4 border-t border-line py-2 first:border-t-0 print:block print:border-0 print:py-0">
            <dt className="text-muted">
              <span className="sr-only print:not-sr-only">{i ? "Before, " : "Latest, "}</span>
              {formatDay(x.at).replace(/^\w+, /, "")}
            </dt>
            <dd className="text-2xl font-bold print:text-base">
              {x.total} <span className="text-sm font-normal text-muted">of {x.form * 3}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
