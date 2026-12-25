import type { ReactNode } from "react";
import { Heading } from "@/components/focus";
import { consultAt } from "@/lib/notes";
import { PATIENT } from "@/lib/session-types";
import { formatWhen } from "@/lib/time";

export function Header({ title, step, nested, after, action, children }: { title: string; step?: string; nested?: boolean; after?: string; action?: ReactNode; children?: ReactNode }) {
  const style = "text-2xl font-bold md:text-[28px] print:text-xl";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-60">
        {nested ? (
          <h2 className={style}>{title}</h2>
        ) : (
          // Polite: a new step can arrive while the doctor is using something else.
          <Heading polite step={step} className={style}>
            {title}
          </Heading>
        )}
        <p className="mt-1 text-sm text-muted">
          {PATIENT} (made-up patient) · consult {formatWhen(consultAt)}
          {after ? ` · ${after}` : ""}
        </p>
        {children}
      </div>
      {action}
    </div>
  );
}
