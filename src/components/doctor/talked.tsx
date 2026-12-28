"use client";

import { Icon } from "@/components/icon";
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

/** The starters marked so far, kept in this browser for this approval. */
export const useTalked = (approvalKey: string) => read(useStored(TALKED_KEY), approvalKey);

/** A mark the doctor keeps in this browser during the consult. It is sent nowhere and not printed. */
export function Talked({ approvalKey, index, lead }: { approvalKey: string; index: number; lead?: boolean }) {
  const on = read(useStored(TALKED_KEY), approvalKey);
  const pressed = on.includes(index);
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`no-print inline-flex items-center gap-2.5 text-accent-strong ${lead ? "min-h-12 rounded-btn bg-surface pr-5 pl-3.5 text-[0.9375rem] font-semibold" : "min-h-11 rounded-field text-sm font-medium"}`}
      onClick={() => setStored(TALKED_KEY, JSON.stringify({ key: approvalKey, on: pressed ? on.filter((i) => i !== index) : [...on, index] }))}
    >
      <span aria-hidden="true" className={`grid size-7 place-items-center rounded-lg border-2 transition-colors duration-200 ${pressed ? "border-leaf bg-leaf text-on-accent" : "border-field bg-surface"}`}>
        <Icon name="tick" className={`size-4.5 transition duration-200 ease-out ${pressed ? "" : "scale-50 opacity-0"}`} />
      </span>
      Talked about
    </button>
  );
}
