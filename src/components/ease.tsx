"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { TIMING } from "@/lib/use-glide";

/**
 * Its content can change size without a jump: the height eases to the new one, and what is below follows.
 * For content that is swapped, such as a text field in place of a text. A part that only opens and shuts uses `.fold` or `unfold`.
 * Neither those nor another Ease go inside: they change their height themselves, frame by frame.
 */
export function Ease({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last: { width: number; height: number } | null = null;
    // Called after layout and before the paint, so the new size is never seen first.
    const watch = new ResizeObserver(() => {
      // It can still be called once while the part leaves the page.
      if (!box.current || !inner.current) return;
      const now = { width: inner.current.offsetWidth, height: inner.current.offsetHeight };
      const was = last;
      last = now;
      // Another width is a turned phone, and no height is a part that is not shown.
      if (!was || was.width !== now.width || !was.height || !now.height || was.height === now.height) return;
      const from = box.current.offsetHeight;
      box.current.getAnimations().forEach((a) => a.id === TIMING.id && a.cancel());
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const clip = { overflow: "clip", overflowClipMargin: "1rem" };
      // A glide that was cut short goes on from where it is.
      box.current.animate([{ height: `${from === now.height ? was.height : from}px`, ...clip }, { height: `${now.height}px`, ...clip }], TIMING);
    });
    watch.observe(inner.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={className}>
      <div ref={inner} className="flow-root">
        {children}
      </div>
    </div>
  );
}
