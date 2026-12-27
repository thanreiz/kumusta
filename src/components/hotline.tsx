"use client";

import { useContext, useRef } from "react";
import { useHeight } from "@/lib/use-height";
import { Icon } from "./icon";
import { Heard } from "./safety-reply";

/** Stays at the bottom of the window. Put it after the page's main element. It says how tall it is, so focus never lands under it. */
export function HotlineBanner() {
  const ref = useRef<HTMLElement>(null);
  useHeight(ref, "--hotline-h");
  return (
    <aside
      ref={ref}
      aria-label="Crisis hotline"
      className="no-print sticky bottom-(--nav-h,0px) z-20 order-last mt-auto flex flex-wrap items-center gap-x-2 bg-bg px-5 pt-1 text-sm text-ink wide:justify-center"
    >
      {/* With large text the button moves to its own row, so the number stays on one line. */}
      <span className="min-w-0 flex-1 basis-28 leading-tight wide:flex-none">Need to talk to someone?</span>
      <a href="tel:1553" className="inline-flex min-h-11 min-w-11 items-center gap-1.5 font-semibold whitespace-nowrap text-danger">
        <Icon name="phone" className="size-5" />
        Call NCMH 1553
      </a>
    </aside>
  );
}

/** For the patient screens other than the check-in: shown only after something risky was heard, because the reply there points to it. */
export function HotlineIfHeard() {
  return useContext(Heard) ? <HotlineBanner /> : null;
}
