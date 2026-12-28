"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { Arcs, Logo, MoodFace } from "@/components/art";
import { CheckinCard, Green, type Saved } from "@/components/checkin-card";
import { DemoNext } from "@/components/demo-next";
import { DoctorLink } from "@/components/doctor-link";
import { Heading } from "@/components/focus";
import { Icon, eventIcon } from "@/components/icon";
import { logoText, topRow } from "@/components/nav";
import { SafetyReply } from "@/components/safety-reply";
import { Button, buttonClass, Card } from "@/components/ui";
import { WeekStrip, words } from "@/components/week-strip";
import { duePrompt, endOfDay, markAsked, newAnytimeId, nextEvent, openEvents, pickEvent, revisited } from "@/lib/checkin";
import { eventById, isDay, type CalEvent } from "@/lib/events";
import { acknowledgeHello, showHello } from "@/lib/hello";
import { allNotes, consultAt, reviewFrom, reviewOpen } from "@/lib/notes";
import { phqDue } from "@/lib/phq";
import type { Entry } from "@/lib/state";
import { DOCTOR } from "@/lib/session-types";
import { update, useAppState } from "@/lib/store";
import { isMuted } from "@/lib/topics";
import { dayKey, formatWhen, weekday } from "@/lib/time";
import { useGlide } from "@/lib/use-glide";
import { weekOf } from "@/lib/week";

const manila = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", ...options }).formatToParts(new Date(iso));
const part = (parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;

function greeting(iso: string) {
  const hour = Number(part(manila(iso, { hour: "2-digit", hourCycle: "h23" }), "hour"));
  return `Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}, Ana`;
}

const clockTime = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** When it happened: the end of the event, or the check-in itself. */
function timeOf(entry: Entry) {
  const end = eventById(entry.eventId)?.end;
  return end && dayKey(end) === dayKey(entry.at) ? end : entry.at;
}

/** The check-ins of one day this week, as Ana wrote them. It hangs from that day in the week. */
function ThatDay({ entries, reading, className, onRead, onClose }: { entries: Entry[]; reading?: string; className: string; onRead: (id?: string) => void; onClose: () => void }) {
  const note = useRef<HTMLElement>(null);
  // On a phone it can open under the hotline. Bring it up once the card has its size.
  useEffect(() => {
    let gone = false;
    const card = note.current!.parentElement!;
    Promise.allSettled(card.getAnimations().map((a) => a.finished)).then(() => {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!gone) note.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    });
    return () => {
      gone = true;
    };
  }, []);
  const title = (e: Entry) => eventById(e.eventId)?.title ?? "Check-in";
  const [only] = entries;
  return (
    <section ref={note} id="that-day" aria-label="That day" className={`relative mb-1.5 rounded-2xl bg-accent-soft px-4 py-3.5 wrap-anywhere ${className}`}>
      <div className="animate-[fade-in_300ms_var(--ease-out)]">
        {entries.length === 1 ? (
          <>
            <h3 className="pr-9 text-base text-accent-strong">{title(only)}</h3>
            <p className="pr-9 text-sm text-accent-strong">
              {words[only.tap]}, {weekday(timeOf(only))} at {clockTime(timeOf(only))}
            </p>
            {only.line ? <p className="mt-2.5">{only.line}</p> : null}
          </>
        ) : (
          <>
            <h3 className="pr-9 text-base text-accent-strong">
              {weekday(only.at)}, {entries.length} check-ins
            </h3>
            <ul className="mt-2 -mb-2">
              {entries.map((e) => {
                const row = (
                  <>
                    <MoodFace tap={e.tap} className="size-7 shrink-0 @max-[15rem]:hidden" />
                    <span className="sr-only">{words[e.tap]}:</span>
                    {/* The time goes under a long name. */}
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
                      <span className="mr-auto font-semibold">{title(e)}</span>
                      <span className="text-sm text-accent-strong">{clockTime(timeOf(e))}</span>
                    </span>
                  </>
                );
                const look = "flex min-h-12 w-full items-center gap-3 py-1 text-left";
                const open = reading === e.eventId;
                return (
                  <li key={e.eventId}>
                    {/* Only a check-in with words has something to open. */}
                    {e.line ? (
                      <button type="button" aria-expanded={open} className={`${look} rounded-field`} onClick={() => onRead(open ? undefined : e.eventId)}>
                        {row}
                        <Icon name="chevron" className={`size-4 text-accent-strong transition duration-200 ease-out ${open ? "rotate-90" : ""}`} />
                      </button>
                    ) : (
                      <div className={`${look} pr-7 @max-[15rem]:pr-0`}>{row}</div>
                    )}
                    {open ? <p className="animate-[fade-in_300ms_var(--ease-out)] pr-7 pb-3 pl-10 @max-[15rem]:px-0">{e.line}</p> : null}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
      <button
        type="button"
        aria-label="Close"
        className="absolute top-2 right-1.5 grid size-11 place-items-center rounded-field text-accent-strong transition duration-200 ease-out hover:bg-line"
        onClick={() => {
          document.querySelector<HTMLElement>('[aria-controls="that-day"]')?.focus({ preventScroll: true });
          onClose();
        }}
      >
        <Icon name="close" className="size-5" />
      </button>
    </section>
  );
}

export default function Home() {
  const state = useAppState();
  const afterSafety = !!state?.heard;
  const [message, setMessage] = useState("");
  // The check-in the patient started. Moving the clock puts it away.
  const [anytime, setAnytime] = useState<{ at: string; id: string } | null>(null);
  const router = useRouter();
  // The last answered question and its demo time. Moving the clock puts it away.
  const [last, setLast] = useState<(Omit<Saved, "heavy"> & { at: string; event: CalEvent }) | null>(null);
  // The day opened in the week. Moving the clock closes it.
  const [day, setDay] = useState<{ at: string; key: string; reading?: string } | null>(null);
  const [allAlso, setAllAlso] = useState(false);
  // The glide runs after a render of this page.
  const [, ease] = useReducer((n: number) => n + 1, 0);
  const main = useRef<HTMLElement>(null);
  useGlide(main);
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
  const heavy = afterSafety;

  // Offered after an answer or when nothing is asked, so a question always stands alone.
  const shortCheck = phqDue(state) && !skippedToday.length && !own && (saved || !due);

  const today = dayKey(state.now);
  // This week before today. A topic Ana asked not to hear about stays away.
  const week = new Set(weekOf(state).map((d) => d.key));
  const earlier = allNotes(state).filter((e) => week.has(dayKey(e.at)) && dayKey(e.at) < today && !isMuted(state, e.eventId));
  const selected = day?.at === state.now ? day.key : null;
  const dayNotes = earlier.filter((e) => dayKey(e.at) === selected).sort((a, b) => Date.parse(timeOf(a)) - Date.parse(timeOf(b)));
  const event = answered?.event ?? due;
  const hello = greeting(state.now);
  // The rest of a busy day. It waits here instead of being asked one after another.
  const also = skippedToday.length ? [] : openEvents(state).filter((e) => e.id !== event?.id);
  const shownAlso = allAlso || also.length < 4 ? also : also.slice(0, 2);

  return (
    <main ref={main} className="flex flex-1 flex-col">
      {/* The green goes on under it, in the check-in or the greeting. */}
      <header className={`grain relative bg-deep text-on-deep ${topRow}`}>
        <Arcs />
        <Heading data-still className={`relative min-h-11 ${logoText}`}>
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
      {event ? (
        <CheckinCard
          key={event.id}
          event={event}
          greeting={hello}
          time={isDay(event.id) ? "Today" : dayKey(event.end) === today ? `Today, ${clockTime(event.end)}` : formatWhen(event.end)}
          saved={answered && saved ? { tap: saved, when: answered.when, heavy } : null}
          picked={picked?.id === event.id}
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
          onWriting={ease}
          onDone={() => setLast(null)}
        />
      ) : !skippedToday.length ? (
        <section aria-label="No question for now">
          {/* Trimmed to the letters, so every gap here is the same 24 px as the one above and below. */}
          <Green greeting={hello} className="pb-6" row="flex-col items-start gap-6 *:[text-box:trim-both_cap_alphabetic]">
            <h2 className="text-[1.875rem]">Nothing to ask right now. I&apos;m here.</h2>
            {next ? (
              <p className="text-on-deep-muted">
                Next on your calendar: {next.title}, {formatWhen(next.start)}.
              </p>
            ) : null}
            <Button
              variant="light"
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
      <div data-glide className="slides relative mx-auto flex w-full max-w-[38.5rem] flex-1 flex-col gap-3 px-5 pt-3 pb-6">
        <p role="status" className="text-center font-semibold text-accent empty:hidden">
          {message}
        </p>
        {skippedToday.length && !event ? (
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
                    update((s) => pickEvent(s, e.id));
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
        {also.length ? (
          <section aria-label="Also today" className="rounded-card bg-card px-4 py-3.5">
            <h2>{also.every((e) => dayKey(e.end) === today) ? "Also today" : "Earlier"}</h2>
            <p className="mt-1 text-sm text-muted">Pick any you like, or none.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {shownAlso.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-btn bg-accent-soft px-4 py-2 text-left text-[0.9375rem] font-semibold text-accent-strong transition duration-200 ease-out hover:bg-line active:scale-96"
                  onClick={() => {
                    setMessage("");
                    setLast(null);
                    setAnytime(null);
                    update((s) => pickEvent(s, e.id));
                    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
                    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
                  }}
                >
                  {e.title} <span className="text-sm font-normal">{clockTime(e.end)}</span>
                </button>
              ))}
              {shownAlso.length < also.length ? (
                <button type="button" className="min-h-11 rounded-btn px-3 text-[0.9375rem] font-semibold text-accent-strong hover:underline hover:underline-offset-4" onClick={() => setAllAlso(true)}>
                  {also.length - shownAlso.length} more
                </button>
              ) : null}
            </div>
          </section>
        ) : null}
        <section data-week aria-label="Your week" className="@container rounded-card bg-card px-3 pt-3.5 pb-2">
          <h2 className="mx-1 mb-1">Your week</h2>
          <WeekStrip state={state} selected={selected} open={new Set(earlier.map((e) => dayKey(e.at)))} onSelect={(key) => {
              if (key === selected) return setDay(null);
              // The latest one is open first: its face is the one in the week.
              setDay({ at: state.now, key, reading: earlier.find((e) => dayKey(e.at) === key)?.eventId });
            }}
          />
          {dayNotes.length ? <ThatDay key={selected} entries={dayNotes} reading={day?.reading} onRead={(reading) => day && setDay({ ...day, reading })} className={selected === weekOf(state).find((d) => d.tap || d.today)?.key ? "rounded-tl-none" : ""} onClose={() => setDay(null)} /> : null}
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
        {/* From the saved check-in, so a reload does not lose the way on. */}
        {!state.approval && state.entries.some((e) => e.at === state.now) ? (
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
          <section aria-label="Weekly questions" className="@container flex flex-wrap items-center gap-3.5 rounded-card bg-card px-4 py-3.5">
            <div className="flex flex-[1_1_14rem] items-center gap-3.5">
              {/* With very large text the words need its room. */}
              <Icon name="clipboard" className="size-6 text-accent-strong @max-[16rem]:hidden" />
              <div className="min-w-0 flex-1 wrap-anywhere">
                <h2 className="text-base font-semibold">{state.phqForm === 9 ? "Nine" : "Two"} short questions</h2>
                <p className="text-sm text-muted">About your last 2 weeks.</p>
              </div>
            </div>
            {/* Under the words on a phone, beside them where there is room. */}
            <div className="flex grow flex-wrap gap-2 sm:grow-0 *:grow *:min-w-fit! *:basis-0 *:px-5! *:whitespace-nowrap">
              <Button variant="secondary" onClick={() => update((s) => ({ ...s, phqSnoozedAt: s.now }))}>
                Not now
              </Button>
              <Link href="/phq" className={buttonClass()}>
                Answer
              </Link>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
