"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { Arcs, Logo, MoodFace } from "@/components/art";
import { CheckinCard, Green, type Saved } from "@/components/checkin-card";
import { DemoNext } from "@/components/demo-next";
import { DoctorLink } from "@/components/doctor-link";
import { Heading } from "@/components/focus";
import { Icon, eventIcon } from "@/components/icon";
import { logoText, topRow } from "@/components/nav";
import { Heard, SafetyReply } from "@/components/safety-reply";
import { Button, Card } from "@/components/ui";
import { WeekStrip, words } from "@/components/week-strip";
import { duePrompt, endOfDay, markAsked, newAnytimeId, nextEvent, pickSkipped, revisited } from "@/lib/checkin";
import { eventById, isDay, type CalEvent } from "@/lib/events";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { allNotes, consultAt, reviewFrom, reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import type { Entry } from "@/lib/state";
import { DOCTOR } from "@/lib/session-types";
import { update, useAppState } from "@/lib/store";
import { isMuted } from "@/lib/topics";
import { dayKey, formatDay, formatWhen, weekday } from "@/lib/time";
import { weekOf } from "@/lib/week";

const manila = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", ...options }).formatToParts(new Date(iso));
const part = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;

function greeting(iso: string) {
  const hour = Number(part(manila(iso, { hour: "2-digit", hourCycle: "h23" }), "hour"));
  return `Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, Ana`;
}

const clockTime = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** One saved check-in, as Ana wrote it. */
function Past({ entry }: { entry: Entry }) {
  return (
    <div className="flex gap-3.5">
      <MoodFace tap={entry.tap} className="size-10.5" />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <h3 className="text-[1.0625rem]">{eventById(entry.eventId)?.title ?? "Check-in"}</h3>
        <p className="text-sm text-muted">{words[entry.tap]}</p>
        {entry.line ? <p className="mt-2">{entry.line}</p> : null}
        <p className="mt-4 text-sm text-muted">
          {formatDay(entry.at)} <span className="ml-1.5">{clockTime(entry.at)}</span>
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const state = useAppState();
  const afterSafety = useContext(Heard);
  const [message, setMessage] = useState("");
  // The check-in the patient started. Moving the clock puts it away.
  const [anytime, setAnytime] = useState<{ at: string; id: string } | null>(null);
  const router = useRouter();
  // The last answered question and its demo time. Moving the clock puts it away.
  const [last, setLast] = useState<(Omit<Saved, "heavy"> & { at: string; event: CalEvent; changing?: boolean }) | null>(null);
  // The day picked in the week. Moving the clock goes back to today.
  const [day, setDay] = useState<{ at: string; key: string } | null>(null);
  if (!state) return null;
  const answered = last?.at === state.now ? last : null;
  const saved = answered && !answered.changing ? answered.tap : null;
  const skippedToday = endOfDay(state);
  // An event picked from the end-of-day card stays up until it is answered or skipped again.
  const picked = revisited(state);
  const own = anytime?.at === state.now ? eventById(anytime.id) : undefined;
  const due = own ?? picked ?? (skippedToday.length ? null : duePrompt(state));
  const next = nextEvent(state);
  // No smile when something hard was just said.
  const heavy = afterSafety || weekOf(state).some((d) => d.today && d.tap === "hard");

  // Offered after an answer or when nothing is asked, so a question always stands alone.
  const shortCheck = phqDue(state) && !skippedToday.length && !own && (saved || !due);

  const today = dayKey(state.now);
  const selected = day?.at === state.now ? day.key : today;
  // This week before today. A topic Ana asked not to hear about stays away.
  const week = new Set(weekOf(state).map((d) => d.key));
  const earlier = allNotes(state).filter((e) => week.has(dayKey(e.at)) && dayKey(e.at) < today && !isMuted(state, e.eventId));
  const dayNotes = earlier.filter((e) => dayKey(e.at) === selected);
  const event = answered?.event ?? due;
  const hello = greeting(state.now);
  const asking = selected === today && event;

  return (
    <main className="flex flex-1 flex-col">
      {/* The green goes on under it, in the check-in or the greeting. */}
      <header className={`grain relative bg-deep text-on-deep ${topRow}`}>
        <Arcs />
        <Heading className={`relative min-h-11 ${logoText}`}>
          <Logo />
        </Heading>
        <DoctorLink />
      </header>
      {/* On the page before the answer, so the change is announced. */}
      <p role="status" className="sr-only">
        {saved ? "Saved." : ""}
      </p>
      {/* One block, so after a skip focus lands on the next question in it. */}
      <div>
      {asking ? (
        <CheckinCard
          key={event.id}
          event={event}
          greeting={hello}
          time={isDay(event.id) ? "Today" : dayKey(event.end) === today ? `Today, ${clockTime(event.end)}` : formatWhen(event.end)}
          saved={answered && saved ? { tap: saved, when: answered.when, heavy } : null}
          changing={answered?.changing}
          kept={state.entries.find((e) => e.eventId === event.id)?.line}
          onSaved={(tap) => {
            setAnytime(null);
            setMessage("");
            setLast({ at: state.now, tap, when: Date.now(), event });
          }}
          onSkipped={(text) => {
            setAnytime(null);
            setLast(null);
            setMessage(text);
          }}
          onChange={(changing) => answered && setLast({ ...answered, when: 0, changing })}
          onDone={() => setLast(null)}
        />
      ) : selected === today && !skippedToday.length ? (
        <section aria-label="No question for now">
          <Green greeting={hello}>
            <h2 className="mt-3 w-full text-[1.875rem]">Nothing to ask right now. I&apos;m here.</h2>
            {next ? (
              <p className="mt-3 w-full text-on-deep-muted">
                Next on your calendar: {next.title}, {formatWhen(next.start)}.
              </p>
            ) : null}
            <Button
              variant="light"
              className="mt-5"
              onClick={() => {
                setMessage("");
                setAnytime({ at: state.now, id: newAnytimeId(state) });
              }}
            >
              Check in anyway
            </Button>
          </Green>
        </section>
      ) : (
        <Green greeting={hello} />
      )}
      </div>
      <SafetyReply />
      <div className="slides relative mx-auto flex w-full max-w-[38.5rem] flex-1 flex-col gap-3 px-5 pt-2 pb-6">
        <p role="status" className="text-center font-semibold text-accent empty:hidden">
          {message}
        </p>
        {selected !== today ? (
          <Card key={selected} label="That day">
            <div className="flex flex-col gap-4">
              {dayNotes.map((e) => (
                <Past key={e.eventId} entry={e} />
              ))}
            </div>
            <button type="button" className="mt-2 -mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-field font-medium text-accent" onClick={() => setDay(null)}>
              <Icon name="back" className="size-5" />
              Back to today
            </button>
          </Card>
        ) : skippedToday.length && !event ? (
          <Card label="End of day">
            <Heading as="h2" polite className="text-xl leading-7!">Before the day ends, want to go back to any of these?</Heading>
            <div className="mt-3 flex flex-col gap-2">
              {skippedToday.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="flex min-h-13 items-center gap-3 rounded-2xl bg-bg px-4 text-left font-semibold transition duration-200 ease-out hover:bg-accent-soft active:scale-96"
                  onClick={() => {
                    setMessage("");
                    update((s) => pickSkipped(s, e.id));
                  }}
                >
                  <Icon name={eventIcon(e.title)} className="size-6 text-accent" />
                  {e.title}
                </button>
              ))}
              <Button variant="quiet" onClick={() => update(markAsked)}>
                No, that&apos;s okay
              </Button>
            </div>
          </Card>
        ) : null}
        <section data-week aria-label="Your week" className="rounded-card bg-card px-3 pt-3.5 pb-2">
          <h2 className="mx-1 mb-1">Your week</h2>
          <WeekStrip state={state} selected={selected} open={new Set(earlier.map((e) => dayKey(e.at)))} onSelect={(key) => setDay(key === today ? null : { at: state.now, key })} />
        </section>
        {/* The evening before, the card below says this and more. */}
        {Date.parse(state.now) < Date.parse(consultAt) && !(reviewOpen(state) && !state.approval) ? (
          <Link href="/notes" className="flex items-center gap-3.5 rounded-card bg-accent-soft px-4 py-3.5 text-accent-strong transition duration-200 ease-out hover:bg-line">
            <Icon name="calendar" className="size-6" />
            <span className="min-w-0 flex-1 wrap-anywhere">
              <strong className="block font-semibold">Your next visit with {DOCTOR}</strong>
              <span className="block text-sm">
                {weekday(consultAt)}, {clockTime(consultAt)}. You choose which notes go.
              </span>
            </span>
            <Icon name="next" className="size-5" />
          </Link>
        ) : null}
        {saved && !state.approval ? (
          <DemoNext
            text="Skip ahead to the evening before the consult."
            action="Next: Ana’s notes"
            onNext={() => {
              update((s) => (Date.parse(s.now) < Date.parse(reviewFrom()) ? { ...s, now: reviewFrom() } : s));
              router.push("/notes");
            }}
          />
        ) : null}
        {/* Under the question, so its three answers stay above the hotline. */}
        {showHello(state) && !saved ? (
          <Card label="Hello">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2">
                <Icon name="wave" className="size-6 text-accent" />
                Hello again. No need to catch up.
              </p>
              <Button variant="secondary" onClick={() => update(acknowledgeHello)}>
                Okay
              </Button>
            </div>
          </Card>
        ) : null}
        {reviewOpen(state) && !state.approval ? (
          <Card label="Consult tomorrow">
            <p className="flex items-center gap-2">
              <Icon name="consult" className="size-6 text-accent" />
              You have a consult tomorrow.
            </p>
            <Link href="/notes" className="inline-flex min-h-11 items-center font-semibold text-accent-strong underline">
              Check your notes before sending them
            </Link>
          </Card>
        ) : null}
        {shortCheck ? (
          <Card label="Weekly questions">
            <p className="flex items-center gap-2">
              <Icon name="clipboard" className="size-5 text-accent" />
              I have a short check, just {state.phqForm} questions.
            </p>
            <div className="mt-1 flex flex-wrap gap-4">
              <Link href="/phq" className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4">
                Answer now
              </Link>
              <Button variant="quiet" className="px-2!" onClick={() => update((s) => ({ ...s, phqSnoozedAt: s.now }))}>
                Not now
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
