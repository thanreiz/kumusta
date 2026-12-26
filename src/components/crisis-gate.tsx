"use client";

import { useEffect, useRef, useState } from "react";
import { answerReachOut } from "@/lib/safety";
import { update, useAppState } from "@/lib/store";
import { focusOn } from "./focus";
import { Button, Card, HotlineNumbers, Screen } from "./ui";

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
        {children}
        {/* Under the page, so the header stays at the top. */}
        {asked ? (
          <p role="status" className="mx-auto w-full max-w-xl text-center px-4 pb-2 font-semibold text-accent">
            {asked === "yes" ? "Okay. Your request to be contacted is logged. (This is only a demo.)" : "Okay. The hotline is here if you need it."}
          </p>
        ) : null}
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
        <HotlineNumbers />
        {crisis.tier === "serious" ? (
          <p className="rounded-btn border border-danger-line bg-danger-soft p-3">
            As I said at the start, this also goes to the clinic staff log. (This is only a demo: nobody is really contacted, so please call the hotline.)
          </p>
        ) : null}
        <Card label="Reach out">
          <h2 className="text-lg">Want someone from <span className="whitespace-nowrap">E-Konsulta</span> to reach out?</h2>
          <p className="mt-1 text-sm text-muted">It&apos;s your choice. Either answer is okay.</p>
          <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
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
