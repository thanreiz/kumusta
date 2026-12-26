"use client";

import Link from "next/link";
import { useContext, useState } from "react";
import { Icon, Logo, Parol, eventIcon } from "@/components/art";
import { CheckinCard } from "@/components/checkin-card";
import { DoctorLink } from "@/components/doctor-link";
import { Heading } from "@/components/focus";
import { logoText, topRow } from "@/components/nav";
import { SafetyAnswer, SafetyReply } from "@/components/safety-reply";
import { Button, Card } from "@/components/ui";
import { WeekStrip, words } from "@/components/week-strip";
import { duePrompt, endOfDay, markAsked, nextEvent } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import type { Tap } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";
import { weekOf } from "@/lib/week";

export default function Home() {
  const state = useAppState();
  const afterSafety = useContext(SafetyAnswer) !== null;
  const [message, setMessage] = useState("");
  const [revisit, setRevisit] = useState<string | null>(null);
  // The last tap and its demo time. Moving the clock puts the panel away.
  const [last, setLast] = useState<{ at: string; tap: Tap } | null>(null);
  if (!state) return null;
  const saved = last?.at === state.now ? last.tap : null;
  const skippedToday = endOfDay(state);
  // An event picked from the end-of-day card stays up until it is answered or skipped again.
  const picked = revisit && !state.entries.some((e) => e.eventId === revisit) ? eventById(revisit) : undefined;
  const due = picked ?? (skippedToday.length ? null : duePrompt(state));
  const next = nextEvent(state);
  // No smile when something hard was just said.
  const heavy = afterSafety || weekOf(state).some((d) => d.today && d.tap === "hard");

  // Offered after an answer or when nothing is asked, so a question always stands alone.
  const shortCheck = phqDue(state) && !skippedToday.length && (saved || !due);

  return (
    <main className="flex flex-1 flex-col">
      <header className="bg-night text-on-night">
        <div className={topRow}>
          <Heading className={logoText}>
            <Logo />
          </Heading>
          <DoctorLink />
        </div>
        <WeekStrip state={state} />
      </header>
      <SafetyReply />
      {/* On the page before the answer, so the change is announced. */}
      <p role="status" className="sr-only">
        {saved ? "Saved." : ""}
      </p>
      <div className="mx-auto flex w-full max-w-[47.5rem] flex-1 flex-col gap-6 px-4 py-6">
        <p role="status" className="text-center font-semibold text-accent empty:hidden">
          {message}
        </p>
        {showHello(state) && !saved ? (
          <Card label="Hello" tone="notice">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>Hello again. No need to catch up.</p>
              <Button variant="secondary" onClick={() => update(acknowledgeHello)}>
                Okay
              </Button>
            </div>
          </Card>
        ) : null}
        {reviewOpen(state) && !state.approval ? (
          <Card label="Consult tomorrow" tone="notice">
            <p>You have a consult tomorrow.</p>
            <Link href="/notes" className="inline-flex min-h-11 items-center font-semibold text-accent-strong underline">
              Check your notes before sending them
            </Link>
          </Card>
        ) : null}
        <div className="flex flex-1 flex-col justify-center gap-8">
          {saved ? (
            <section
              aria-label="Saved"
              className="flex flex-col items-center gap-3 text-center transition duration-500 starting:translate-y-2 starting:opacity-0"
            >
              {/* It smiles only when the answer was good. */}
              <Parol look={saved === "good" ? "content" : "blank"} className="w-36 max-w-full" />
              <Heading as="h2" className="text-2xl">
                Saved.
              </Heading>
              <p className="text-muted">Today: {words[saved]}</p>
              <Button onClick={() => setLast(null)}>Done</Button>
            </section>
          ) : skippedToday.length && !picked ? (
            <section aria-label="End of day" className="flex flex-col items-center gap-3">
              <Parol className="w-24" />
              <h2 className="text-center text-xl">Before the day ends, want to go back to any of these?</h2>
              <div className="mt-1 flex w-full max-w-md flex-col gap-2">
                {skippedToday.map((e) => (
                  <Button
                    key={e.id}
                    variant="choice"
                    onClick={() => {
                      setRevisit(e.id);
                      setMessage("");
                      update(markAsked);
                    }}
                  >
                    <Icon name={eventIcon(e.title)} className="size-5 shrink-0 text-accent" />
                    {e.title}
                  </Button>
                ))}
                <Button variant="quiet" onClick={() => update(markAsked)}>
                  No, that&apos;s okay
                </Button>
              </div>
            </section>
          ) : due ? (
            <CheckinCard
              key={due.id}
              event={due}
              onSaved={(tap) => {
                setRevisit(null);
                setMessage("");
                setLast({ at: state.now, tap });
              }}
              onSkipped={(text) => {
                setRevisit(null);
                setMessage(text);
              }}
            />
          ) : (
            <section aria-label="No question for now" className="flex flex-col items-center gap-3 text-center">
              <Parol look={heavy ? "blank" : "awake"} className="w-36 max-w-full" />
              <h2 className="text-2xl">Nothing to ask right now. I&apos;m here.</h2>
              {next ? (
                <p className="max-w-[34ch] text-muted">
                  Next on your calendar: {next.title}, {formatWhen(next.start)}.
                </p>
              ) : null}
            </section>
          )}
          {shortCheck ? (
            <section aria-label="Weekly questions" className="flex flex-wrap items-center justify-center gap-x-6 border-t border-line pt-3 text-sm">
              <p>I have a short check, just {state.phqForm} questions.</p>
              <div className="flex gap-4">
                <Link href="/phq" className="inline-flex min-h-11 items-center px-2 font-semibold text-accent underline underline-offset-4">
                  Answer now
                </Link>
                <Button variant="quiet" className="px-2!" onClick={() => update((s) => ({ ...s, phqSnoozedAt: s.now }))}>
                  Not now
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  );
}
