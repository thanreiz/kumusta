"use client";

import { useEffect, useRef, useState } from "react";
import { answerReachOut } from "@/lib/safety";
import { update, useAppState } from "@/lib/store";
import { focusOn } from "./focus";
import { Button, Card, HotlineBanner, Screen } from "./ui";

/** Takes over the patient screens whenever an answer looks risky. */
export function CrisisGate({ children }: { children: React.ReactNode }) {
  const crisis = useAppState()?.crisis;
  const [asked, setAsked] = useState<"yes" | "no" | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!crisis) return;
    // Also after a reload: the safety screen is the one thing to read.
    focusOn(top.current!.querySelector("h1")!);
    window.scrollTo(0, 0);
  }, [crisis]);

  if (!crisis) {
    return (
      <>
        {asked ? (
          <p role="status" className="mx-auto w-full max-w-md px-4 pt-4 text-sm font-medium text-accent">
            {asked === "yes" ? "Okay. Your request to be contacted is logged. (This is only a demo.)" : "Okay. The hotline is here if you need it."}
          </p>
        ) : null}
        {children}
      </>
    );
  }

  const answer = (yes: boolean) => {
    setAsked(yes ? "yes" : "no");
    update((s) => answerReachOut(s, yes));
  };

  return (
    <div ref={top}>
      <Screen title="I'm here. You are not alone." intro="It sounds like you are carrying something heavy. You can talk to someone now.">
        <HotlineBanner urgent />
        {crisis.tier === "serious" ? (
          <p className="rounded-btn bg-danger-soft p-3 text-sm">
            As I said at the start, this also goes to the clinic staff log. (This is only a demo: nobody is really contacted, so please call the hotline.)
          </p>
        ) : null}
        <Card label="Reach out">
          <h2 className="font-semibold">Want someone from E-Konsulta to reach out?</h2>
          <p className="mt-1 text-sm text-muted">It&apos;s your choice. Either answer is okay.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" className="min-h-14" onClick={() => answer(true)}>
              Yes, please
            </Button>
            <Button variant="secondary" className="min-h-14" onClick={() => answer(false)}>
              Not now
            </Button>
          </div>
        </Card>
      </Screen>
    </div>
  );
}
