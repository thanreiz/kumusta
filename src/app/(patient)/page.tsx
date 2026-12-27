"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { Curve, Logo, MoodFace } from "@/components/art";
import { CheckinCard, type Saved } from "@/components/checkin-card";
import { DemoNext } from "@/components/demo-next";
import { DoctorLink } from "@/components/doctor-link";
import { Heading } from "@/components/focus";
import { Icon, eventIcon } from "@/components/icon";
import { logoText, topRow } from "@/components/nav";
import { Heard, SafetyReply } from "@/components/safety-reply";
import { Button, Card } from "@/components/ui";
import { WeekStrip, words } from "@/components/week-strip";
import { duePrompt, endOfDay, markAsked, newAnytimeId, nextEvent, pickSkipped, revisited } from "@/lib/checkin";
import { eventById, type CalEvent } from "@/lib/events";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { allNotes, consultAt, reviewFrom, reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import type { Entry } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { isMuted } from "@/lib/topics";
import { dayKey, formatDay, formatWhen, weekday } from "@/lib/time";
import { weekOf } from "@/lib/week";

const manila = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", ...options }).formatToParts(new Date(iso));
const part = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;

/** "Sun, 27 Dec" */
function shortDate(iso: string) {
  const parts = manila(iso, { weekday: "short", day: "numeric", month: "short" });
  return `${part(parts, "weekday")}, ${part(parts, "day")} ${part(parts, "month")}`;
}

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
        <p className="mt-4 text-sm font-semibold">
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
  const [last, setLast] = useState<(Omit<Saved, "heavy"> & { at: string; event: CalEvent }) | null>(null);
  // The day picked in the week. Moving the clock goes back to today.
  const [day, setDay] = useState<{ at: string; key: string } | null>(null);
  if (!state) return null;
  const answered = last?.at === state.now ? last : null;
  const saved = answered?.tap ?? null;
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

  return (
    <main className="flex flex-1 flex-col">
      {/* On a phone the green ends in a curve. On a computer it is a plain row with the navigation in it. */}
      <header className="bg-deep text-on-deep max-wide:-mb-3 max-wide:bg-transparent">
        <div className={`bg-deep ${topRow} max-wide:grid max-wide:grid-cols-[1fr_auto_1fr] max-wide:gap-x-2 max-wide:bg-accent max-wide:pt-2 max-wide:pb-1`}>
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-gold-soft text-lg font-medium text-ink ring-2 ring-surface wide:hidden">
            A
          </span>
          {/* On a computer the date goes under the name, to leave the row to the navigation. */}
          <div className="contents wide:flex wide:flex-col wide:gap-1">
            <Heading className={`${logoText} max-wide:order-3 max-wide:justify-self-end max-wide:text-lg`}>
              <Logo />
            </Heading>
            <p className="text-sm leading-5 font-medium max-wide:order-2 wide:text-xs wide:leading-4">{shortDate(state.now)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 max-wide:order-4 max-wide:col-span-3 max-wide:relative max-wide:z-10 max-wide:-mb-2 max-wide:has-[p:empty]:-mt-1 max-wide:has-[p:empty]:-mb-6 max-wide:justify-center max-wide:empty:hidden wide:contents">
            <DoctorLink />
          </div>
        </div>
        <div className="relative h-16 overflow-hidden wide:hidden">
          <Curve />
        </div>
      </header>
      <SafetyReply />
      {/* On the page before the answer, so the change is announced. */}
      <p role="status" className="sr-only">
        {saved ? "Saved." : ""}
      </p>
      <div className="slides relative mx-auto flex w-full max-w-xl flex-1 flex-col gap-2.5 px-5 pb-6 wide:pt-6">
        <div data-week>
          <p className="text-2xl leading-8 font-medium tracking-[-0.015em]">{greeting(state.now)}</p>
          {Date.parse(state.now) < Date.parse(consultAt) ? (
            <p className="text-sm leading-5 text-muted">
              Your consult is on {weekday(consultAt)}, {clockTime(consultAt)}
            </p>
          ) : null}
        </div>
        <WeekStrip
          state={state}
          className="-mx-1.5"
          selected={selected}
          open={new Set(earlier.map((e) => dayKey(e.at)))}
          onSelect={(key) => setDay(key === today ? null : { at: state.now, key })}
        />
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
        ) : event && (answered || !skippedToday.length || due) ? (
          <CheckinCard
            key={event.id}
            event={event}
            saved={answered ? { tap: answered.tap, when: answered.when, heavy } : null}
            onSaved={(tap) => {
              setAnytime(null);
              setMessage("");
              setLast({ at: state.now, tap, when: Date.now(), event });
            }}
            onSkipped={(text) => {
              setAnytime(null);
              setMessage(text);
            }}
            onDone={() => setLast(null)}
          >
            {state.approval ? null : (
              <DemoNext
                text="Skip ahead to the evening before the consult."
                action="Next: Ana’s notes"
                onNext={() => {
                  update((s) => (Date.parse(s.now) < Date.parse(reviewFrom()) ? { ...s, now: reviewFrom() } : s));
                  router.push("/notes");
                }}
              />
            )}
          </CheckinCard>
        ) : skippedToday.length ? (
          <Card label="End of day">
            <h2 className="text-xl leading-7!">Before the day ends, want to go back to any of these?</h2>
            <div className="mt-3 flex flex-col gap-2">
              {skippedToday.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="flex min-h-13 items-center gap-3 rounded-2xl bg-surface px-4 text-left font-semibold transition duration-200 ease-out hover:bg-accent-soft active:scale-96"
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
        ) : (
          <Card label="No question for now">
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <h2 className="text-2xl leading-8!">Nothing to ask right now. I&apos;m here.</h2>
              {next ? (
                <p className="max-w-[34ch] text-muted">
                  Next on your calendar: {next.title}, {formatWhen(next.start)}.
                </p>
              ) : null}
              <Button
                className="mt-1"
                onClick={() => {
                  setMessage("");
                  setAnytime({ at: state.now, id: newAnytimeId(state) });
                }}
              >
                Check in anyway
              </Button>
            </div>
          </Card>
        )}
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
        {earlier.length ? (
          <div data-week>
            <h2 className="mt-3 mb-3 text-xl leading-7!">Earlier this week</h2>
            <ul className="flex flex-col gap-3">
              {earlier.map((e) => (
                <li key={e.eventId} className="flex items-start gap-3 rounded-card bg-card p-4">
                  <div className="min-w-0 flex-1">
                    <Past entry={e} />
                  </div>
                  <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-leaf text-on-accent">
                    <Icon name="tick" className="size-4.5" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </main>
  );
}
