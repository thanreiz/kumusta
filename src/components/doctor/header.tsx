import type { ReactNode } from "react";
import { Heading } from "@/components/focus";
import { consultAt } from "@/lib/notes";
import { PATIENT } from "@/lib/session-types";
import { formatWhen } from "@/lib/time";

const title = "text-lg wide:text-2xl print:text-xl";
/** Under the top row on a phone, which the status line also uses. */
const small = "mt-1 text-sm text-muted max-wide:not-print:mt-7";

/** On a phone the title is centred in the shell's top row, between its two squares. */
const up = "max-wide:not-print:-mt-13 max-wide:not-print:min-h-13 max-wide:not-print:pt-1 max-wide:not-print:text-center";

/** The top of a doctor or staff page. */
export function Band({ children, nested }: { children: ReactNode; nested?: boolean }) {
  // First, also when a notice comes before it in the page.
  return <header className={`${nested ? "pt-3" : `order-first ${up}`} flex flex-wrap items-start justify-between gap-3 wide:items-center wide:pt-7 print:p-0`}>{children}</header>;
}

export function StaffHeader() {
  return (
    <Band>
      <div className="min-w-0 flex-1">
        <Heading className={`${title} max-wide:not-print:px-13`}>Clinic staff log</Heading>
        <p className={small}>Demo view. Ana is made up, and nobody is contacted.</p>
      </div>
    </Band>
  );
}

/** `bare` leaves out the patient line, where the page shows the patient itself. */
type Props = { title: string; step?: string; nested?: boolean; bare?: boolean; action?: ReactNode };

export function Header({ title: text, step, nested, bare, action }: Props) {
  return (
    <Band nested={nested}>
      <div className="min-w-0 flex-1 basis-48">
        {nested ? (
          <h2 className={title}>{text}</h2>
        ) : (
          // Polite: a new step can arrive while the doctor is using something else.
          <Heading polite step={step} className={`${title} max-wide:not-print:px-13`}>
            {text}
          </Heading>
        )}
        {bare ? null : (
          <p className={small}>
            {PATIENT} (made-up patient) · consult {formatWhen(consultAt)}
          </p>
        )}
      </div>
      {action}
    </Band>
  );
}
