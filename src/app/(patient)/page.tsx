"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckinCard } from "@/components/checkin-card";
import { Button, Card, HotlineBanner, Screen } from "@/components/ui";
import { duePrompt, endOfDay, markAsked, nextEvent } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import { update, useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

export default function Home() {
  const state = useAppState();
  const [message, setMessage] = useState("");
  const [revisit, setRevisit] = useState<string | null>(null);
  if (!state) return null;
  const skippedToday = endOfDay(state);
  // An event picked from the end-of-day card stays up until it is answered or skipped again.
  const picked = revisit && !state.entries.some((e) => e.eventId === revisit) ? eventById(revisit) : undefined;
  const due = picked ?? (skippedToday.length ? null : duePrompt(state));
  const next = nextEvent(state);

  return (
    <Screen title="Kumusta" intro="Isang tap lang. Pwede ring hindi.">
      <p role="status" className="text-sm font-medium text-accent empty:hidden">
        {message}
      </p>
      {reviewOpen(state) && !state.approval ? (
        <Card label="Consult bukas" tone="notice">
          <p className="font-medium">May consult ka bukas.</p>
          <Link href="/notes" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
            Tingnan ang mga note mo bago ipadala
          </Link>
        </Card>
      ) : null}
      {skippedToday.length && !picked ? (
        <Card label="End of day">
          <h2 className="text-xl font-semibold">Bago matapos ang araw, gusto mo bang balikan?</h2>
          <div className="mt-3 flex flex-col gap-2">
            {skippedToday.map((e) => (
              <Button
                key={e.id}
                variant="secondary"
                onClick={() => {
                  setRevisit(e.id);
                  setMessage("");
                  update(markAsked);
                }}
              >
                {e.title}
              </Button>
            ))}
            <Button variant="quiet" onClick={() => update(markAsked)}>
              Hindi na, okay lang
            </Button>
          </div>
        </Card>
      ) : due ? (
        <CheckinCard
          key={due.id}
          event={due}
          onDone={(m) => {
            setRevisit(null);
            setMessage(m);
          }}
        />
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
      {phqDue(state) && !skippedToday.length ? (
        <Card label="Weekly questions">
          <p className="font-medium">May maikling tanong ako, {state.phqForm} lang.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href="/phq" className="inline-flex min-h-11 items-center rounded-btn border border-line px-4 text-sm font-medium hover:border-accent">
              Sige, sagutan
            </Link>
            <Button variant="quiet" onClick={() => update((s) => ({ ...s, phqSnoozedAt: s.now }))}>
              Hindi muna
            </Button>
          </div>
        </Card>
      ) : null}
      <HotlineBanner />
    </Screen>
  );
}
