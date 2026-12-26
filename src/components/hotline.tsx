"use client";

import { useRef } from "react";
import { useHeight } from "@/lib/use-height";
import { Icon } from "./art";

/** Stays at the bottom of the window. Put it after the page's main element. It says how tall it is, so focus never lands under it. */
export function HotlineBanner() {
  const ref = useRef<HTMLElement>(null);
  useHeight(ref, "--hotline-h");
  return (
    <aside
      ref={ref}
      aria-label="Crisis hotline"
      className="no-print sticky bottom-(--nav-h,0px) z-20 order-last mt-auto flex flex-wrap items-center gap-x-2 border-t border-danger-line bg-danger-soft py-1 pr-3 pl-4 text-sm text-danger wide:justify-center"
    >
      <Icon name="phone" className="size-5.5 shrink-0" />
      {/* With large text the button moves to its own row, so the number stays on one line. */}
      <span className="min-w-0 flex-1 basis-28 leading-tight wide:flex-none">Need to talk to someone now?</span>
      <a href="tel:1553" className="inline-flex min-h-11 min-w-11 items-center rounded-field border-[1.5px] border-danger bg-surface px-3 font-semibold whitespace-nowrap">
        Call NCMH 1553
      </a>
    </aside>
  );
}
