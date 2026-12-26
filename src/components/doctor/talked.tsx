"use client";

import { Icon } from "@/components/art";
import { Button } from "@/components/ui";
import { TALKED_KEY } from "@/lib/care";
import { setStored, useStored } from "@/lib/store";

/** The marked starters for this approval. Marks made for another approval are ignored. */
function read(raw: string | null | undefined, key: string): number[] {
  try {
    const marks = JSON.parse(raw ?? "null");
    return marks?.key === key && Array.isArray(marks.on) ? marks.on : [];
  } catch {
    return [];
  }
}

/** A mark the doctor keeps in this browser during the consult. It is sent nowhere and not printed. */
export function Talked({ approvalKey, index }: { approvalKey: string; index: number }) {
  const on = read(useStored(TALKED_KEY), approvalKey);
  const pressed = on.includes(index);
  return (
    <Button
      variant={pressed ? "primary" : "secondary"}
      aria-pressed={pressed}
      className="no-print px-4! text-sm"
      onClick={() => setStored(TALKED_KEY, JSON.stringify({ key: approvalKey, on: pressed ? on.filter((i) => i !== index) : [...on, index] }))}
    >
      {pressed ? <Icon name="check" className="size-4" /> : null}
      Talked about
    </Button>
  );
}
