"use client";

import { useState } from "react";
import { CheckinCard } from "@/components/checkin-card";
import { Card, HotlineBanner, Screen } from "@/components/ui";
import { duePrompt, nextEvent } from "@/lib/checkin";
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
