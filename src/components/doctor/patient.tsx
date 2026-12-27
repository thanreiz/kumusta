// Who the patient is and what came up: in the green panel on a computer, above the content on a phone.
import { isMismatch } from "@/lib/mismatch";
import { consultAt } from "@/lib/notes";
import type { Shared } from "@/lib/payload";
import { PATIENT } from "@/lib/session-types";
import type { Approval } from "@/lib/state";
import { formatWhen } from "@/lib/time";

/** The sleep and alone words are the ones in lib/learned.ts. */
const themes: [string, (e: Shared) => boolean][] = [
  ["sleep", (e) => /tulog|puyat|sleep|slept|insomnia/i.test(e.line)],
  ["being alone", (e) => /mag-?isa|alone|lonely/i.test(e.line)],
  ["tap and words differ", isMismatch],
];

/** The initial in a peach circle. */
export const Initial = ({ className = "" }: { className?: string }) => (
  <span aria-hidden="true" className={`no-print grid size-18 shrink-0 place-items-center rounded-full bg-peach text-2xl font-semibold text-on-peach ${className}`}>
    {PATIENT[0]}
  </span>
);

/** `quiet` is the colour of the small line, which differs on green and on white. */
export function Who({ approval, quiet, time }: { approval: Approval | null; quiet: string; time: string }) {
  return (
    <div className="min-w-0">
      <p className="text-lg font-bold wide:text-[2.125rem] wide:tracking-[-0.02em] wide:leading-tight print:text-sm">{PATIENT}</p>
      {approval ? (
        <p className={`text-sm ${quiet}`}>
          {approval.entries.length} check-ins shared · {approval.removedCount} withheld
        </p>
      ) : null}
      <p className={`mt-1.5 text-sm font-semibold ${time}`}>{formatWhen(consultAt)}</p>
    </div>
  );
}

/** Only themes the approved entries already show. Nothing is rated. */
export function CameUp({ approval, pill, className = "" }: { approval: Approval; pill: string; className?: string }) {
  const found = themes.filter(([, has]) => approval.entries.some(has));
  if (!found.length) return null;
  return (
    <section aria-label="What came up" className={`no-print ${className}`}>
      <h2 className="text-lg wide:text-[0.9375rem]">What came up</h2>
      <ul className="pops mt-2 flex flex-wrap gap-2 [--at:300ms]">
        {found.map(([name]) => (
          <li key={name} className={`rounded-full px-3 py-1 text-sm ${pill}`}>
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}
