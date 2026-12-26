"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";

const HEADINGS = "h1, h2, h3";
const CONTROLS = "button:not(:disabled), a[href], input, select, textarea, summary";

// Nothing takes focus until the person has done something, so a first page load is left alone.
let acted = false;
if (typeof window !== "undefined") {
  for (const type of ["keydown", "pointerdown", "click"]) window.addEventListener(type, () => (acted = true), { capture: true, once: true });
}

export function focusOn(el: HTMLElement) {
  if (el.matches(HEADINGS)) el.tabIndex = -1;
  el.focus({ preventScroll: true });
}

const nothingFocused = () => !document.activeElement || document.activeElement === document.body;

type Props = HTMLAttributes<HTMLHeadingElement> & { as?: "h1" | "h2"; step?: string | number; polite?: boolean; onlyChanges?: boolean };

/**
 * The heading of a screen or step. It takes focus when it appears and when `step` changes.
 * `polite` is for changes that arrive on their own, so focus is not pulled off something else.
 * `onlyChanges` leaves the arrival to the screen's own heading.
 */
export function Heading({ as: H = "h1", step, polite, onlyChanges, ...props }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(step);
  const changed = useRef(false);
  useEffect(() => {
    changed.current ||= step !== first.current;
    if (onlyChanges && !changed.current) return;
    if (acted && (!polite || nothingFocused())) focusOn(ref.current!);
  }, [step, polite, onlyChanges]);
  return <H ref={ref} {...props} />;
}

/** When the focused control is taken off the page, moves focus to the nearest heading, or else control, that is left. */
export function FocusKeeper() {
  useEffect(() => {
    let last: Element | null = null;
    let parents: Element[] = [];
    const remember = (e: FocusEvent) => {
      last = e.target as Element;
      parents = [];
      for (let el = last.parentElement; el; el = el.parentElement) parents.push(el);
    };
    const shown = (within: Element, selector: string) => [...within.querySelectorAll<HTMLElement>(selector)].find((el) => el.getClientRects().length);
    const observer = new MutationObserver(() => {
      if (!last || last.isConnected || !nothingFocused()) return;
      last = null;
      for (const parent of parents) {
        if (!parent.isConnected) continue;
        const next = shown(parent, HEADINGS) ?? shown(parent, CONTROLS);
        if (next) return focusOn(next);
      }
    });
    document.addEventListener("focusin", remember);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("focusin", remember);
      observer.disconnect();
    };
  }, []);
  return null;
}
