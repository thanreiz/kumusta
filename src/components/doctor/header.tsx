import type { ReactNode } from "react";
import { Heading } from "@/components/focus";
import { consultAt } from "@/lib/notes";
import { PATIENT } from "@/lib/session-types";
import { formatWhen } from "@/lib/time";

const box = "flex flex-wrap items-center justify-between gap-3";
const title = "text-2xl print:text-xl";
const small = "mt-1 text-sm text-on-night-muted print:text-muted";

/** The dark band at the top of a doctor or staff page. It reaches the edges of the shell's main element. */
export function Band({ children, nested }: { children: ReactNode; nested?: boolean }) {
  // First, also when a notice comes before it in the page.
  return <header className={`${nested ? "" : "order-first"} -mx-4 bg-night px-4 py-4 text-on-night wide:-mx-8 wide:px-8 wide:py-6 print:m-0 print:bg-transparent print:p-0 print:text-ink ${box}`}>{children}</header>;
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

type Props = { title: string; step?: string; nested?: boolean; after?: string; action?: ReactNode; children?: ReactNode };

export function Header({ title: text, step, nested, after, action, children }: Props) {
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
        <p className={small}>
          {PATIENT} (made-up patient) · consult {formatWhen(consultAt)}
          {after ? ` · ${after}` : ""}
        </p>
        {children ? <p className={small}>{children}</p> : null}
      </div>
      {action}
    </>
  );
  return <Band nested={nested}>{inside}</Band>;
}
