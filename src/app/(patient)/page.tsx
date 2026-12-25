"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckinCard } from "@/components/checkin-card";
import { Card, HotlineBanner, Screen } from "@/components/ui";
import { duePrompt, nextEvent } from "@/lib/checkin";
import { reviewOpen } from "@/lib/notes";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

export default function Home() {
  const state = useAppState();
  const [message, setMessage] = useState("");
  if (!state) return null;
  const due = duePrompt(state);
  const next = nextEvent(state);

  return (
    <Screen title="Kumusta" intro="Isang tap lang. Pwede ring hindi.">
      <p role="status" className="text-sm font-medium text-accent empty:hidden">
        {message}
      </p>
      {reviewOpen(state) && !state.approval ? (
        <Card label="Consult bukas" className="border-accent">
          <p className="font-medium">May consult ka bukas.</p>
          <Link href="/notes" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
            Tingnan ang mga note mo bago ipadala
          </Link>
        </Card>
      ) : null}
      {due ? (
        <CheckinCard key={due.id} event={due} onDone={setMessage} />
      ) : (
        <Card label="Wala munang tanong">
          <p>Wala muna akong itatanong. Nandito lang ako.</p>
          {next ? (
            <p className="mt-1 text-sm text-muted">
              Susunod sa calendar mo: {next.title}, {formatWhen(next.start)}.
            </p>
          ) : null}
        </Card>
      )}
      <HotlineBanner />
    </Screen>
  );
}
