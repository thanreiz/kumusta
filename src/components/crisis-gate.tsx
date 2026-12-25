"use client";

import { useEffect, useRef, useState } from "react";
import { answerReachOut } from "@/lib/safety";
import { update, useAppState } from "@/lib/store";
import { Button, Card, HotlineBanner, Screen } from "./ui";

/** Takes over the patient screens whenever an answer looks risky. */
export function CrisisGate({ children }: { children: React.ReactNode }) {
  const crisis = useAppState()?.crisis;
  const [asked, setAsked] = useState<"yes" | "no" | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (crisis) top.current?.focus();
  }, [crisis]);

  if (!crisis) {
    return (
      <>
        {asked ? (
          <p role="status" className="mx-auto w-full max-w-md px-4 pt-4 text-sm font-medium text-accent">
            {asked === "yes" ? "Sige. Naka-log na ang request mo para kontakin ka. (Demo lang ito.)" : "Okay. Nandito lang ang hotline kung kailangan mo."}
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
    <div ref={top} tabIndex={-1} className="outline-none">
      <Screen title="Nandito ako. Hindi ka nag-iisa." intro="Mukhang mabigat ang dinadala mo. May makakausap ka ngayon.">
        <HotlineBanner urgent />
        {crisis.tier === "serious" ? (
          <p className="rounded-btn bg-danger-soft p-3 text-sm">
            Gaya ng sinabi ko sa simula, naka-alerto na ang on-duty staff ng clinic. (Demo lang ito: walang totoong napadalhan, kaya tumawag sa hotline.)
          </p>
        ) : null}
        <Card label="Reach out">
          <h2 className="font-semibold">Want someone from E-Konsulta to reach out?</h2>
          <p className="mt-1 text-sm text-muted">Ikaw ang bahala. Parehong okay ang sagot.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="secondary" className="min-h-14" onClick={() => answer(true)}>
              Oo, sige
            </Button>
            <Button variant="secondary" className="min-h-14" onClick={() => answer(false)}>
              Hindi muna
            </Button>
          </div>
        </Card>
      </Screen>
    </div>
  );
}
