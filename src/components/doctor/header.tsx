import type { ReactNode } from "react";
import { consultAt } from "@/lib/notes";
import { PATIENT } from "@/lib/session-types";
import { formatWhen } from "@/lib/time";

export function Header({ title, nested, after, action, children }: { title: string; nested?: boolean; after?: string; action?: ReactNode; children?: ReactNode }) {
  const H = nested ? "h2" : "h1";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-60">
        <H className="text-2xl font-bold md:text-[28px] print:text-xl">{title}</H>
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
