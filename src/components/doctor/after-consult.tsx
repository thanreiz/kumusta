"use client";

import { Icon } from "@/components/icon";
import { Button } from "@/components/ui";
import { finishConsult } from "@/lib/care";
import { PATIENT } from "@/lib/session-types";
import { Confirm } from "./finish";

/** Ends the consult. The print button is here only where the frame has no room for it. */
export function AfterConsult({ connected }: { connected: boolean }) {
  return (
    <section aria-label="After the consult" className="no-print rounded-card bg-accent-soft p-5 wide:flex wide:items-start wide:justify-between wide:gap-6">
      <h2 className="sr-only">After the consult</h2>
      <p className="text-[0.9375rem] max-wide:mb-3 wide:py-3">{connected ? `Deletes ${PATIENT}'s shared notes from our server.` : `Removes ${PATIENT}'s shared notes from this page.`}</p>
      <div className="wide:w-72">
        <Confirm action="Finish consult" question={`Delete ${PATIENT}'s shared notes${connected ? " and this session's staff log" : ""}? This cannot be undone.`} run={finishConsult} />
      </div>
      <Button variant="quiet" className="mt-1 w-full wide:hidden" onClick={() => window.print()}>
        <Icon name="print" className="size-5" />
        Print this page
      </Button>
    </section>
  );
}
