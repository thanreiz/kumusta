"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { differing } from "@/lib/mismatch";
import type { Tap } from "@/lib/state";

/** The line, with the sentences that differ from the tap marked. `on` is for a card that is gold or already green, where the mark must be white. */
export const Differs = ({ tap, line, on }: { tap: Tap; line: string; on?: boolean }) =>
  differing({ tap, line }).map((p, i) =>
    p.differs ? (
      <mark key={i} className={`rounded-md box-decoration-clone px-1 text-ink print:bg-transparent print:p-0 ${on ? "bg-surface" : "bg-accent-soft"}`}>
        {p.text}
      </mark>
    ) : (
      p.text
    ),
  );

/** Folds a long quote after three lines. Paper always shows all of it. */
export function Fold({ tap, text }: { tap: Tap; text: string }) {
  const [open, setOpen] = useState(false);
  const line = <Differs tap={tap} line={text} />;
  if (text.length <= 180) return <p className="wrap-anywhere">{line}</p>;
  return (
    <>
      <p className={`wrap-anywhere ${open ? "" : "line-clamp-3 print:line-clamp-none"}`}>{line}</p>
      <Button variant="quiet" aria-expanded={open} className="no-print -ml-2 px-2! text-sm" onClick={() => setOpen(!open)}>
        {open ? "Show less" : "Show all"}
      </Button>
    </>
  );
}
