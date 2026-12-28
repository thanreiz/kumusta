"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { leaveLine } from "@/lib/checkin";
import { update } from "@/lib/store";
import { endGlide } from "@/lib/use-glide";
import { Icon } from "./icon";
import { Button, fieldClass } from "./ui";

/**
 * New words are checked for risk when their field goes away, or the whole page does (a reload, a closed tab).
 * Returns what to call with every change.
 */
export function useCheckOnLeave(topic: string, value = "") {
  const words = useRef(value);
  useEffect(() => {
    let checked = words.current;
    const check = () => {
      const typed = words.current;
      if (typed === checked) return;
      checked = typed;
      update((s) => leaveLine(s, topic, typed));
    };
    window.addEventListener("pagehide", check);
    return () => {
      window.removeEventListener("pagehide", check);
      check();
    };
  }, [topic]);
  return (typed: string) => {
    words.current = typed;
  };
}

type Props = {
  id: string;
  /** What the words are about, for the safety check: a check-in, "about" or "learned". */
  topic: string;
  label: ReactNode;
  /** The words above the field already say it, so only a screen reader gets the label. */
  labelHidden?: boolean;
  value: string;
  max: number;
  rows?: number;
  onChange: (value: string) => void;
  /** Leaves without saving. */
  onBack: () => void;
  /** Left out where something else saves the words. */
  onSave?: () => void;
  /** One more button, next to Save. */
  children?: ReactNode;
};

/**
 * The one way to write something. It drops in softly, always has a way back, and stands still while someone types.
 * However it goes away (Back, another tab, another question), new words in it are checked for risk.
 */
export function WriteField({ id, topic, label, labelHidden, value, max, rows = 2, onChange, onBack, onSave, children }: Props) {
  const typed = useCheckOnLeave(topic, value);

  return (
    <div className="animate-[drop-in_300ms_var(--ease-out)]">
      <label htmlFor={id} className={labelHidden ? "sr-only" : "text-sm font-semibold"}>
        {label}
      </label>
      <textarea
        id={id}
        autoFocus
        onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
        rows={rows}
        maxLength={max}
        value={value}
        onChange={(e) => {
          endGlide();
          typed(e.target.value);
          onChange(e.target.value);
        }}
        className={`mt-1.5 resize-none ${fieldClass}`}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" className="mr-auto inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-field text-sm font-semibold text-accent hover:underline hover:underline-offset-4" onClick={onBack}>
          <Icon name="back" className="size-4.5" />
          Back
        </button>
        <p data-still className="text-sm text-muted">
          {value.length}/{max}
        </p>
        {children}
        {onSave ? <Button onClick={onSave}>Save</Button> : null}
      </div>
    </div>
  );
}
