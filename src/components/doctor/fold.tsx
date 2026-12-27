"use client";

import { useState } from "react";
import { Ease } from "@/components/ease";
import { Button } from "@/components/ui";
import { differing } from "@/lib/mismatch";
import type { Tap } from "@/lib/state";

/** The line, with the sentences that differ from the tap marked. `on` is for a ground that is gold or already green, where the mark must be white. */
export const Differs = ({ tap, line, on }: { tap: Tap; line: string; on?: boolean }) =>
  differing({ tap, line }).map((p, i) =>
    p.differs ? (
      <mark key={i} className={`rounded-md box-decoration-clone px-1 text-ink transition-colors duration-300 ${on ? "bg-surface" : "bg-accent-soft"}`}>
        {p.text}
      </mark>
    ) : (
      p.text
    ),
  );

/** Folds a long quote after three lines. */
export function Fold({ tap, text, on }: { tap: Tap; text: string; on?: boolean }) {
  const [open, setOpen] = useState(false);
  const line = <Differs tap={tap} line={text} on={on} />;
  if (text.length <= 180) return <p className="wrap-anywhere">{line}</p>;
  return (
    <>
      {/* The button stays outside, so it follows the height instead of jumping to its place. */}
      <Ease className="self-stretch">
        <p className={`wrap-anywhere ${open ? "" : "line-clamp-3"}`}>{line}</p>
      </Ease>
      <Button variant="quiet" aria-expanded={open} className="-ml-2 px-2! text-sm" onClick={() => setOpen(!open)}>
        {open ? "Show less" : "Show all"}
      </Button>
    </>
  );
}
