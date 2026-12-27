import type { ReactNode } from "react";
import { Band } from "./art";
import { Heading } from "./focus";
import { SafetyReply } from "./safety-reply";

/** A small tag beside the title. Filled, so the gold lines do not run through the words. */
export const topTag = "flex items-center gap-1.5 rounded-2xl bg-deep-raised px-3 py-1.5";

/** The green top of a patient page: the title, and its tags on the right on a computer. The first cards overlap its lower edge. */
export function PageTop({ title, step, children }: { title: ReactNode; step: string; children: ReactNode }) {
  return (
    <Band left="w-[calc(50%-35rem)] mask-[linear-gradient(to_right,black_30%,transparent)]" right="w-[calc(50%-18rem)]" className="pb-22 wide:pt-7 wide:pb-25">
      <div className="relative mx-auto max-w-[67.5rem] wrap-anywhere">
        <div className="flex flex-col gap-3 wide:flex-row wide:items-center wide:justify-between">
          <Heading step={step} className="text-[2.375rem] tracking-[-0.02em] wide:text-4xl">
            {title}
          </Heading>
          <div className="flex flex-wrap gap-2 text-sm wide:max-w-[23rem] wide:justify-end">{children}</div>
        </div>
        <SafetyReply className="text-on-deep" />
      </div>
    </Band>
  );
}
