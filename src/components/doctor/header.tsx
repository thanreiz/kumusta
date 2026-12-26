import type { ReactNode } from "react";
import { Heading } from "@/components/focus";
import { consultAt } from "@/lib/notes";
import { PATIENT } from "@/lib/session-types";
import { formatWhen } from "@/lib/time";

const box = "flex flex-wrap items-center justify-between gap-3";
const title = "text-xl wide:text-2xl print:text-xl";
const small = "mt-1 text-sm text-on-night-muted print:text-muted";

/** The dark band at the top of a doctor or staff page. It reaches the edges of the shell's main element. */
export function Band({ children, nested }: { children: ReactNode; nested?: boolean }) {
  // First, also when a notice comes before it in the page.
  return <header className={`${nested ? "" : "order-first"} -mx-4 bg-night px-4 py-3 text-on-night wide:-mx-8 wide:px-8 wide:py-6 print:m-0 print:bg-transparent print:p-0 print:text-ink ${box}`}>{children}</header>;
}

export function StaffHeader() {
  return (
    <Band>
      <div>
        <Heading className={title}>Clinic staff log</Heading>
        <p className={small}>Demo view. Ana is made up, and nobody is contacted.</p>
      </div>
    </Band>
  );
}

/** `after` follows the consult time. `short` replaces it on a phone, where the row above already names the patient. */
type Props = { title: string; step?: string; nested?: boolean; after?: { full: string; short: string }; action?: ReactNode };

export function Header({ title: text, step, nested, after, action }: Props) {
  const who = `${PATIENT} (made-up patient) · `;
  const inside = (
    <>
      <div className="min-w-0 flex-1 basis-48">
        {nested ? (
          <h2 className={title}>{text}</h2>
        ) : (
          // Polite: a new step can arrive while the doctor is using something else.
          <Heading polite step={step} className={title}>
            {text}
          </Heading>
        )}
        {after ? (
          <p className={small}>
            <span className="max-wide:hidden print:inline">{who}</span>
            {formatWhen(consultAt)} · <span className="wide:hidden print:hidden">{after.short}</span>
            <span className="max-wide:hidden print:inline">{after.full}</span>
          </p>
        ) : (
          <p className={small}>
            {who}consult {formatWhen(consultAt)}
          </p>
        )}
      </div>
      {action}
    </>
  );
  return <Band nested={nested}>{inside}</Band>;
}
