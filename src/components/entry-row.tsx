import type { ReactNode } from "react";
import type { Tap } from "@/lib/state";
import { formatDay } from "@/lib/time";
import { words } from "./week-strip";

/**
 * The text of a check-in in a list, next to its face: the title with its day at the right, then what was written.
 * A title alone sits level with a 40 px face. In a narrow place every day goes under its title, so a list stays even.
 */
export function EntryText({ title, at, tap, children }: { title: ReactNode; at: string; tap?: Tap; children?: ReactNode }) {
  return (
    <div className="@container flex min-h-10 min-w-0 flex-1 flex-col justify-center gap-1 wrap-anywhere">
      <div className="flex flex-col gap-y-0.5 @min-[20rem]:flex-row @min-[20rem]:flex-wrap @min-[20rem]:items-baseline @min-[20rem]:justify-between @min-[20rem]:gap-x-4">
        {title}
        <p className="text-sm leading-snug text-muted">
          {formatDay(at)}
          {tap ? `, ${words[tap]}` : null}
        </p>
      </div>
      {children}
    </div>
  );
}

/** What was written, under the title. */
export const entryLine = "text-[0.9375rem] leading-snug";
