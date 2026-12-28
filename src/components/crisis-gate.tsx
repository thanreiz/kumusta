"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { answerReachOut } from "@/lib/safety";
import type { AppState } from "@/lib/state";
import { getState, update, useAppState } from "@/lib/store";
import { focusOn } from "./focus";
import { SafetyAnswer } from "./safety-reply";
import { Settle } from "./settle";
import { Button, Card, HotlineNumbers, Screen } from "./ui";

/** Takes over the patient screens whenever an answer looks risky. */
export function CrisisGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const crisis = state?.crisis;
  const path = usePathname();
  // The reply stays until the next action: anything that changes what is saved, or another page.
  const [asked, setAsked] = useState<{ answer: "yes" | "no"; after: AppState; path: string } | null>(null);
  if (asked && (asked.after !== state || asked.path !== path)) setAsked(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!crisis) return;
    // Also after a reload: the safety screen is the one thing to read.
    focusOn(top.current!.querySelector("h1")!);
    window.scrollTo(0, 0);
  }, [crisis]);

  if (!crisis) {
    return (
      <SafetyAnswer value={asked?.answer ?? null}>{children}</SafetyAnswer>
    );
  }

  const answer = (yes: boolean) => {
    update((s) => answerReachOut(s, yes));
    setAsked({ answer: yes ? "yes" : "no", after: getState(), path });
  };

  return (
    <div ref={top}>
      <Screen still title="I'm here. You are not alone." intro="It sounds like you are carrying something heavy. You can talk to someone now.">
        <HotlineNumbers />
        {crisis.tier === "serious" ? (
          <p className="rounded-card border border-danger-line bg-danger-soft p-3">
            As I said at the start, this also goes to the clinic staff log. No clinic is connected yet, so nobody will contact you from here. Please call the hotline.
          </p>
        ) : null}
        <Card label="Reach out">
          <h2 className="text-lg">Want someone from <span className="whitespace-nowrap">E-Konsulta</span> to reach out?</h2>
          <p className="mt-1 text-sm text-muted">It&apos;s your choice. Either answer is okay.</p>
          {/* The tap that opened this screen must not answer it too. */}
          <Settle>
            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
              <Button variant="secondary" className="min-h-14" onClick={() => answer(true)}>
                Yes, please
              </Button>
              <Button variant="secondary" className="min-h-14" onClick={() => answer(false)}>
                Not now
              </Button>
            </div>
          </Settle>
        </Card>
      </Screen>
    </div>
  );
}
