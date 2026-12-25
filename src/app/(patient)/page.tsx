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
    <Screen title="Kumusta" intro="One tap is enough. Skipping is fine too.">
      <p role="status" className="text-sm font-medium text-accent empty:hidden">
        {message}
      </p>
      {reviewOpen(state) && !state.approval ? (
        <Card label="Consult tomorrow" tone="notice">
          <p className="font-medium">You have a consult tomorrow.</p>
          <Link href="/notes" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
            Check your notes before sending them
          </Link>
        </Card>
      ) : null}
      {skippedToday.length && !picked ? (
        <Card label="End of day">
          <h2 className="text-xl font-semibold">Before the day ends, want to go back to any of these?</h2>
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
              No, that&apos;s okay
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
        <Card label="No question for now">
          <p>Nothing to ask right now. I&apos;m here.</p>
          {next ? (
            <p className="mt-1 text-sm text-muted">
              Next on your calendar: {next.title}, {formatWhen(next.start)}.
            </p>
          ) : null}
        </Card>
      )}
      {phqDue(state) && !skippedToday.length ? (
        <Card label="Weekly questions">
          <p className="font-medium">I have a short check, just {state.phqForm} questions.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link href="/phq" className="inline-flex min-h-11 items-center rounded-btn border border-line px-4 text-sm font-medium hover:border-accent">
              Answer now
            </Link>
            <Button variant="quiet" onClick={() => update((s) => ({ ...s, phqSnoozedAt: s.now }))}>
              Not now
            </Button>
          </div>
        </Card>
      ) : null}
      <HotlineBanner />
    </Screen>
  );
}
