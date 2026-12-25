"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, Parol, eventIcon } from "@/components/art";
import { CheckinCard } from "@/components/checkin-card";
import { DoctorLink } from "@/components/doctor-link";
import { Heading } from "@/components/focus";
import { Button, Card, HotlineBanner } from "@/components/ui";
import { WeekStrip } from "@/components/week-strip";
import { duePrompt, endOfDay, markAsked, nextEvent } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import { update, useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

export default function Home() {
  const state = useAppState();
  const [message, setMessage] = useState("");
  const [revisit, setRevisit] = useState<string | null>(null);
  // The demo time of the last tap. Moving the clock puts the panel away.
  const [savedAt, setSavedAt] = useState<string | null>(null);
  if (!state) return null;
  const saved = savedAt === state.now;
  const skippedToday = endOfDay(state);
  // An event picked from the end-of-day card stays up until it is answered or skipped again.
  const picked = revisit && !state.entries.some((e) => e.eventId === revisit) ? eventById(revisit) : undefined;
  const due = picked ?? (skippedToday.length ? null : duePrompt(state));
  const next = nextEvent(state);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-4">
      <header className="flex flex-wrap items-center gap-2">
        <Parol className="w-10" />
        <Heading className="text-xl font-bold">Kumusta</Heading>
        <DoctorLink home />
      </header>
      <WeekStrip state={state} />
      {showHello(state) && !saved ? (
        <Card label="Hello" tone="notice">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">Hello again. No need to catch up.</p>
            <Button variant="secondary" onClick={() => update(acknowledgeHello)}>
              Okay
            </Button>
          </div>
        </Card>
      ) : null}
      {/* On the page before the answer, so the change is announced. */}
      <p role="status" className="sr-only">
        {saved ? "Saved." : ""}
      </p>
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
      {saved ? (
        <section
          aria-label="Saved"
          className="flex flex-col items-center gap-2 rounded-card bg-surface p-4 text-center shadow-soft transition duration-500 starting:translate-y-2 starting:opacity-0"
        >
          <Parol lit className="w-40 max-w-full" />
          <Heading as="h2" className="text-4xl font-bold">
            Saved.
          </Heading>
          <Button variant="quiet" className="text-base!" onClick={() => setSavedAt(null)}>
            Done
          </Button>
        </section>
      ) : skippedToday.length && !picked ? (
        <Card label="End of day">
          <h2 className="text-xl font-semibold">Before the day ends, want to go back to any of these?</h2>
          <div className="mt-3 flex flex-col gap-2">
            {skippedToday.map((e) => (
              <Button
                key={e.id}
                variant="secondary"
                className="flex items-center justify-center gap-2"
                onClick={() => {
                  setRevisit(e.id);
                  setMessage("");
                  update(markAsked);
                }}
              >
                <Icon name={eventIcon(e.title)} className="size-5 text-accent" />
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
            setMessage(m ?? "");
            if (m === null) setSavedAt(state.now);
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
    </main>
  );
}
