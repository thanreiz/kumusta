import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { unfold } from "@/components/ui";

/** A line that opens what is behind it. They stand under each other with a thin line between. */
export function Opens({ label, children, className = "" }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <details className={`border-t border-line ${unfold}`}>
      <summary className={`flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden ${className}`}>
        <span className="min-w-0 wrap-anywhere">{label}</span>
        <Icon name="chevron" className="size-4.5 shrink-0 rotate-90 text-muted transition-transform duration-300 ease-out [[open]>summary>&]:-rotate-90" />
      </summary>
      {children}
    </details>
  );
}
