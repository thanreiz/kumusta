"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Pages whose lines are already drawn. The check-in brings its green top back with every question, and the lines stay then. */
const drawn = new WeakSet<Element>();

/** Draws the lines inside once, when a page opens. */
export function Drawn({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = box.current!.closest("main");
    if (!page || drawn.has(page)) return;
    drawn.add(page);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const lines of box.current!.querySelectorAll("svg"))
      // Quick at first, because each line starts out of view, then slow where it is seen.
      lines.querySelectorAll("path").forEach((path, i) =>
        path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { id: "lines", duration: 1200, delay: (i % 8) * 50, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "backwards" }),
      );
  }, []);
  return (
    <div ref={box} aria-hidden="true" className={className}>
      {children}
    </div>
  );
}
