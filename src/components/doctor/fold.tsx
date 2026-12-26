"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

/** Folds a long quote after three lines. Paper always shows all of it. */
export function Fold({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (text.length <= 180) return <p className="wrap-anywhere">{text}</p>;
  return (
    <>
      <p className={`wrap-anywhere ${open ? "" : "line-clamp-3 print:line-clamp-none"}`}>{text}</p>
      <Button variant="quiet" aria-expanded={open} className="no-print -ml-2 px-2! text-sm" onClick={() => setOpen(!open)}>
        {open ? "Show less" : "Show all"}
      </Button>
    </>
  );
}
