"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MoodFace, Stage } from "@/components/art";
import { DemoNext } from "@/components/demo-next";
import { Heading, focusOn } from "@/components/focus";
import { Icon } from "@/components/icon";
import { PageTop, topTag } from "@/components/page-top";
import { Button, IconHeading, buttonClass, fieldClass } from "@/components/ui";
import { words } from "@/components/week-strip";
import { MAX_LINE } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { allNotes, approve, consultAt, editLine, removeEntry, restoreEntry, reviewFrom, reviewOpen, sendStatus, setAbout, setTopic, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import { DOCTOR, LINK_KEY } from "@/lib/session-types";
import type { AppState, Entry, Tap } from "@/lib/state";
import { getState, update, useAppState, useStored } from "@/lib/store";
import { connectionId, parseLink, useSyncStatus } from "@/lib/sync";
import { useTop } from "@/lib/use-top";
import { formatDay, formatWhen, weekday } from "@/lib/time";
import { deleteScore } from "@/lib/phq";
import { isMuted, unmute } from "@/lib/topics";
import { requestStarters } from "@/lib/request-starters";
import { askYou, makeStarters, type Starter } from "@/lib/starters";

const taps: Tap[] = ["good", "okay", "hard"];

const statusLines = {
  unsent: "Not sent yet.",
  sending: `Not sent yet. We can't reach our server, so we'll keep trying.`,
  sent: `Sent to ${DOCTOR}.`,
  "taking-back": `Not taken back yet. This device is offline or can't reach our server, so ${DOCTOR} may still see the earlier notes.`,
  back: `Taken back. ${DOCTOR} can't see your notes until you send again.`,
};

/** Takes the page over right after sending, so the answer is in view without scrolling. */
function Sent({ count, pending, waiting, onBack }: { count: number; pending: boolean; waiting: boolean; onBack: () => void }) {
  useTop();
  const router = useRouter();
  // The heart shows only once the server has the notes. The key brings the new drawing in when that happens.
  const picture = waiting || pending ? "green-wait" : "green-heart";
  return (
    <Stage key={picture} picture={picture} open={picture === "green-heart"}>
      <Heading step={waiting ? "waiting" : pending ? "sending" : "sent"} className="text-3xl">
        {waiting ? "Not sent yet." : pending ? "Sending…" : `Sent to ${DOCTOR}.`}
      </Heading>
      <p className="max-w-[34ch] text-on-deep-muted">
        {waiting
          ? "We can't reach our server. Keep Kumusta open and we'll keep trying."
          : pending
            ? "Keep Kumusta open for a moment."
            : `${count} ${count === 1 ? "check-in" : "check-ins"}, with names and places replaced. Change anything and it comes back to you.`}
      </p>
      <DemoNext light text="Now be the doctor." action="Next: Dr. Lim’s page" onNext={() => router.push("/doctor")} />
      <Button variant="ghost" onClick={onBack}>
        Back to my notes
      </Button>
    </Stage>
  );
}

const card = "rounded-card bg-card p-4.5 shadow-soft";
const pill = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-btn px-4 text-sm font-semibold transition duration-150 ease-out active:scale-96";
const lightPill = `${pill} bg-surface text-accent shadow-soft hover:bg-accent-soft`;
/** A shut part is also hidden, but only once it has folded away. */
const shut = "invisible transition-[visibility] duration-300";

const titleOf = (entry: Entry) => eventById(entry.eventId)?.title ?? "Check-in";

/** One row. Tapping it shows what can be done with that note. */
function Note({ entry, removed, isTopic }: { entry: Entry; removed: boolean; isTopic: boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ line: string; tap: Tap } | null>(null);
  const title = titleOf(entry);
  const note = useRef<HTMLElement>(null);
  // Remove and Undo hide the button that was pressed, so focus goes to the way back, or to the note's name.
  const was = useRef(removed);
  useEffect(() => {
    if (was.current === removed) return;
    was.current = removed;
    focusOn(note.current!.querySelector<HTMLElement>(removed ? "[data-undo]" : "h3")!);
  }, [removed]);
  const doneEditing = () => {
    setDraft(null);
    focusOn(note.current!.querySelector<HTMLElement>("h3")!);
  };

  return (
    <section ref={note} aria-label={title} className="border-t border-line">
      <div className="fold" data-open={removed || undefined}>
        <div inert={!removed} className={removed ? "" : shut}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 px-4.5 py-1.5">
            <p className="min-w-0 flex-1 basis-40 py-2 text-sm text-muted">Removed: {title}. No one else will see it.</p>
            <button type="button" data-undo className={`${pill} text-accent hover:bg-accent-soft`} onClick={() => update((s) => restoreEntry(s, entry.eventId))}>
              <Icon name="undo" className="size-5" />
              Undo
            </button>
          </div>
        </div>
      </div>
      <div className="fold" data-open={!removed || undefined}>
        <div inert={removed} className={removed ? shut : ""}>
          <div className={`transition-colors duration-200 ${open ? "bg-bg" : ""}`}>
            <div className={`relative flex gap-3 px-4.5 py-3 ${open ? "" : "items-center hover:bg-bg"}`}>
              <MoodFace tap={entry.tap} className="size-10" />
              <div className="flex min-w-0 flex-1 flex-col wrap-anywhere">
                {/* The whole row is the button. */}
                <h3 className="leading-snug!">
                  <button type="button" aria-expanded={open} className="text-left font-semibold after:absolute after:inset-0" onClick={() => setOpen(!open)}>
                    {title}
                  </button>
                </h3>
                <p className="-order-1 text-xs text-muted">
                  {formatDay(entry.at)}, {words[entry.tap]}
                </p>
                {entry.line && draft === null ? <p className={`text-[0.9375rem] leading-snug ${open ? "mt-0.5" : "truncate text-muted"}`}>{entry.line}</p> : null}
              </div>
              {isTopic ? <Icon name="star" filled className="size-5 text-accent" /> : null}
              <Icon name="chevron" className={`size-4.5 text-muted transition-transform duration-300 ease-out ${open ? "mt-3 -rotate-90" : "rotate-90"}`} />
            </div>
            <div className="fold" data-open={open || undefined}>
              <div inert={!open} className={open ? "" : shut}>
                {draft === null ? (
                  <div className="grid grid-cols-2 gap-2 px-4.5 pb-4 wide:flex wide:pl-17.5">
                    <button
                      type="button"
                      aria-pressed={isTopic}
                      className={`${pill} col-span-2 ${isTopic ? "bg-gold-soft text-ink" : "bg-accent text-on-accent hover:bg-accent-strong"}`}
                      onClick={() => update((s) => setTopic(s, isTopic ? null : entry.eventId))}
                    >
                      <Icon key={String(isTopic)} name="star" filled={isTopic} className="size-4.5 transition duration-400 ease-out starting:-rotate-70 starting:scale-60" />
                      Talk about this first
                    </button>
                    <button type="button" className={lightPill} onClick={() => setDraft({ line: entry.line ?? "", tap: entry.tap })}>
                      <Icon name="edit" className="size-4.5" />
                      Edit
                    </button>
                    <button type="button" className={lightPill} onClick={() => update((s) => removeEntry(s, entry.eventId))}>
                      <Icon name="trash" className="size-4.5" />
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="rises px-4.5 pb-4">
                    <div role="group" aria-label="How it felt" className="mb-2 grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
                      {taps.map((tap) => (
                        <button
                          key={tap}
                          type="button"
                          aria-pressed={draft.tap === tap}
                          className={`flex min-h-11 flex-col items-center gap-1 rounded-2xl py-2 text-sm font-semibold transition-colors duration-200 ${draft.tap === tap ? "bg-accent text-on-accent" : "bg-surface"}`}
                          onClick={() => setDraft({ ...draft, tap })}
                        >
                          <MoodFace tap={tap} className="size-9" />
                          {words[tap]}
                        </button>
                      ))}
                    </div>
                    <label htmlFor={`edit-${entry.eventId}`} className="text-sm">
                      Edit your line
                    </label>
                    <textarea
                      id={`edit-${entry.eventId}`}
                      autoFocus
                      rows={3}
                      maxLength={MAX_LINE}
                      value={draft.line}
                      onChange={(e) => setDraft({ ...draft, line: e.target.value })}
                      className={`mt-2 ${fieldClass}`}
                    />
                    <div className="mt-2">
                      <Button
                        className="mr-2"
                        onClick={() => {
                          update((s) => editLine(s, entry.eventId, draft.line, draft.tap));
                          doneEditing();
                        }}
                      >
                        Save
                      </Button>
                      <Button variant="quiet" onClick={doneEditing}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function About({ text }: { text: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <section aria-label="Anything else you want Dr. Lim to know?" className={card}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <IconHeading icon="quote">Anything else you want Dr. Lim to know?</IconHeading>
        {draft === null ? (
          <button
            type="button"
            aria-label={text ? "Edit" : "Add something"}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong transition duration-150 ease-out hover:bg-ring-deep active:scale-96"
            onClick={() => setDraft(text)}
          >
            <Icon name={text ? "edit" : "add"} className="size-5" />
          </button>
        ) : null}
      </div>
      {draft === null ? (
        text ? (
          <p className="mt-1 wrap-anywhere">{text}</p>
        ) : null
      ) : (
        <>
          <label htmlFor="edit-about" className="sr-only">
            Anything else you want Dr. Lim to know?
          </label>
          <textarea
            id="edit-about"
            autoFocus
            rows={3}
            maxLength={MAX_LINE}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`mt-2 ${fieldClass}`}
          />
          <Button
            className="mt-2 mr-2"
            onClick={() => {
              update((s) => setAbout(s, draft));
              setDraft(null);
            }}
          >
            Save
          </Button>
          <Button variant="quiet" onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </>
      )}
    </section>
  );
}

export default function Notes() {
  const state = useAppState();
  return state ? <NotesList state={state} /> : null;
}

function NotesList({ state }: { state: AppState }) {
  const notes = allNotes(state);
  const shared = toShared(shareable(state));
  const key = JSON.stringify({ shared, topicId: state.topicId, about: state.about });
  // The local draft is made on this device. Nothing is sent until the patient taps OK.
  const draft = makeStarters(shared, state.topicId);
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState<{ key: string; starters: Starter[] } | null>(null);
  const pending = review?.key === key ? review.starters : null;
  const starters = state.approval?.starters ?? pending ?? draft;
  // A rewritten draft is brought into view, so it is read before it is sent.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!pending) return;
    heading.current!.scrollIntoView({ block: "start" });
    focusOn(heading.current!);
  }, [pending]);
  const withheld = state.entries.length - shared.length;
  const asked = askYou(starters, shared, state.topicId);
  const byId = new Map(state.entries.map((e) => [e.eventId, e]));
  const topic = state.topicId ? byId.get(state.topicId) : undefined;
  const rows = notes.filter((e) => !isMuted(state, e.eventId));
  const recent = (e: Entry) => Date.parse(state.now) - Date.parse(e.at) < 7 * 24 * 60 * 60 * 1000;
  const groups = [
    { name: "This past week", list: rows.filter(recent) },
    { name: "Before that", list: rows.filter((e) => !recent(e)) },
  ].filter((g) => g.list.length);

  const send = async () => {
    setSending(true);
    const doctor = connectionId();
    const result = await requestStarters(shared, state.topicId);
    setSending(false);
    if (connectionId() !== doctor) return; // switched doctors while waiting: the patient approves again
    // Rewritten by the AI: the patient reads it first. Same as the draft: send it now.
    if (JSON.stringify(result) === JSON.stringify(draft)) approveIfUnchanged(result);
    else setReview({ key, starters: result });
  };
  const approveIfUnchanged = (result: Starter[]) => {
    update((s) => (JSON.stringify({ shared: toShared(shareable(s)), topicId: s.topicId, about: s.about }) === key ? approve(s, result) : s));
    if (getState().approval) setJustSent(true);
  };
  const open = reviewOpen(state);
  const [justSent, setJustSent] = useState(false);
  const { waiting, unsaved, ended } = useSyncStatus();
  const linked = parseLink(useStored(LINK_KEY)) !== null;
  // Until the server confirms the latest copy, nothing is called sent or taken back.
  const status = sendStatus(state, linked && (waiting || !!unsaved));
  const approveButton = (
    <Button className="min-h-14 w-full px-3!" disabled={!open || draft.length === 0 || sending} onClick={send}>
      {sending ? null : <Icon name="send" className="size-5" />}
      {sending ? "Preparing…" : `Approve and send ${shared.length} ${shared.length === 1 ? "note" : "notes"}`}
    </Button>
  );

  if (justSent && state.approval) return <Sent count={state.approval.entries.length} waiting={status === "sending" && waiting} pending={status === "sending" && !waiting} onBack={() => setJustSent(false)} />;

  return (
    <main className="@container/screen flex flex-1 flex-col">
      <PageTop
        step="notes"
        title={
          <>
            What Dr.&nbsp;Lim will&nbsp;see
          </>
        }
      >
        <p className={topTag}>
          <Icon name="consult" className="size-4.5" />
          <span>
            Visit {weekday(consultAt).slice(0, 3)}, {formatWhen(consultAt).split(", ").at(-1)}
          </span>
        </p>
        <p role="status" className="rounded-2xl bg-deep-raised px-3 py-1.5 font-semibold">
          {/* The doctor finished, or a day passed: the patient did not take anything back. */}
          {ended && !state.approval
            ? `Your session with ${DOCTOR} has ended. Your check-ins are still on this device.`
            : !waiting && status === "sending"
              ? "Not sent yet. Sending now."
              : !waiting && status === "taking-back"
                ? "Not taken back yet. Telling our server now."
                : statusLines[status]}
        </p>
      </PageTop>

      {/* One column on a phone, in the order it is read. On a computer the notes are on the left. */}
      <div className="slides relative mx-auto -mt-17 flex w-full max-w-[70rem] flex-1 flex-col gap-3.5 px-5 pb-5 wide:-mt-19 wide:grid wide:grid-cols-[minmax(0,1fr)_23rem] wide:grid-rows-[auto_1fr] wide:items-start wide:gap-x-5">
        <div className="flex min-w-0 flex-col gap-3.5 wide:row-span-2">
          <section aria-label="Talk about first" className={`rounded-card p-4.5 shadow-soft ${topic ? "bg-gold-soft" : "bg-card"}`}>
            <h2 className={`flex items-center gap-2 ${topic ? "text-[0.9375rem] font-semibold!" : "text-lg"}`}>
              <Icon name="star" filled={Boolean(topic)} className={topic ? "size-5" : "size-5.5 text-accent"} />
              {topic ? "Talk about this first" : "What do you want to talk about first?"}
            </h2>
            {topic ? (
              <div className="mt-3 flex gap-3.5">
                <MoodFace tap={topic.tap} className="size-12" />
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p className="text-[1.375rem] leading-snug font-bold tracking-[-0.01em]">{topic.line ? `“${topic.line}”` : titleOf(topic)}</p>
                  <p className="mt-1.5 text-sm text-muted">
                    {topic.line ? `${titleOf(topic)}, ` : ""}
                    {formatDay(topic.at)}, {words[topic.tap]}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-1 text-[0.9375rem] text-muted">{rows.length ? "Tap a note below, then “Talk about this first”." : "You have no check-ins yet."}</p>
            )}
          </section>

          <About text={state.about ?? ""} />

          {groups.map((g) => (
            <section key={g.name} aria-label={g.name} className="overflow-clip rounded-card bg-card shadow-soft">
              <h2 className="px-4.5 pt-4 pb-2.5">
                {g.name} <span className="ml-1 text-[0.9375rem] font-normal text-muted">{g.list.length}</span>
              </h2>
              {g.list.map((e) => (
                <Note key={e.eventId} entry={e} removed={state.removed.includes(e.eventId)} isTopic={state.topicId === e.eventId} />
              ))}
            </section>
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <section aria-label="What Dr. Lim may ask you" className={card}>
            <IconHeading ref={heading} icon="talk" className="scroll-mt-4 text-lg">
              What Dr. Lim may ask you
            </IconHeading>
            {asked.length ? (
              <>
                <ul className="mt-1.5">
                  {asked.map((q) => {
                    const about = q.id ? byId.get(q.id) : undefined;
                    return (
                      <li key={q.question} className="flex gap-3 border-t border-line py-3 wrap-anywhere first:border-0">
                        {about ? <MoodFace tap={about.tap} className="size-8" /> : <Icon name="talk" className="size-8 p-1 text-accent" />}
                        <div className="min-w-0 flex-1">
                          <p className="leading-snug font-semibold">{q.question}</p>
                          {about ? (
                            <p className="mt-0.5 text-sm text-muted">
                              {titleOf(about)}
                              {about.line ? `: “${about.line}”` : null}
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {/* When the exact words are already above, they are not repeated. */}
                {asked[0].question === starters[0].text ? null : (
                  <details className="group border-t border-line">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-accent-strong [&::-webkit-details-marker]:hidden">
                      Exact words Dr. Lim gets
                      <Icon name="chevron" className="size-4 transition-transform group-open:rotate-90" />
                    </summary>
                    <ol className="flex list-decimal flex-col gap-2 pb-2 pl-5 text-sm wrap-anywhere">
                      {starters.map((s) => (
                        <li key={s.text}>{s.text}</li>
                      ))}
                    </ol>
                  </details>
                )}
              </>
            ) : (
              <p className="mt-1 text-sm text-muted">No check-ins to share yet.</p>
            )}
            <Link href="/ai-view" className="-mb-2 flex min-h-11 items-center gap-1.5 text-sm text-muted underline underline-offset-4 hover:text-ink">
              <Icon name="shield" className="size-4.5" />
              See which names and places are replaced
            </Link>
          </section>

          <section aria-label="Mood questions" className={card}>
            <IconHeading icon="clipboard">Mood questions</IconHeading>
            <p className="mt-0.5 text-sm text-muted">{DOCTOR} sees only the last two totals.</p>
            <ul className="mt-1">
              {state.scores.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-2 text-sm">
                  PHQ-{x.form}, {formatDay(x.at)}
                  <button type="button" className={`${pill} -mr-2.5 px-2.5! text-accent hover:bg-accent-soft`} onClick={() => update((s) => deleteScore(s, x.id))}>
                    <Icon name="trash" className="size-4.5" />
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            <Link href="/phq" className={`mt-2 w-full ${buttonClass("secondary")}`}>
              Answer the short check
            </Link>
          </section>

          {state.muted.length ? (
            <section aria-label="Never bring up" className={card}>
              <IconHeading icon="mute">Never bring up</IconHeading>
              <p className="mt-0.5 text-sm text-muted">I won&apos;t ask about these, and their check-ins are not sent.</p>
              <ul className="mt-1">
                {state.muted.map((t) => (
                  <li key={t} className="flex items-center justify-between gap-2 text-sm">
                    <span className="first-letter:capitalize">{t}</span>
                    <button type="button" className={`${pill} -mr-2.5 px-2.5! text-accent hover:bg-accent-soft`} onClick={() => update((s) => unmute(s, t))}>
                      <Icon name="undo" className="size-4.5" />
                      Undo
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {!state.approval && (withheld || !open) ? (
            <section aria-label="Send to your doctor" className={card}>
              {withheld ? <p className="text-sm">Left out: {withheld}. Your doctor sees only the number.</p> : null}
              {open ? null : (
                <>
                  <div className={withheld ? "mt-2" : undefined}>{approveButton}</div>
                  <p className="mt-2 text-sm text-muted">You can send this from {formatWhen(reviewFrom())}.</p>
                  <Button variant="secondary" className="mt-2 w-full px-3!" onClick={() => update((s) => ({ ...s, now: reviewFrom() }))}>
                    Jump to the evening before
                  </Button>
                </>
              )}
            </section>
          ) : null}
          {state.approval || state.everSent ? (
            <Link href="/doctor" className={`w-full ${buttonClass("secondary")}`}>
              Open Dr. Lim’s page
            </Link>
          ) : null}
        </div>

        {open && !state.approval ? (
          <div
            data-approve
            className="pointer-events-none z-10 -mx-5 bg-linear-to-t from-bg from-60% to-transparent px-5 pt-5 pb-2 *:pointer-events-auto @min-[15rem]/screen:sticky @min-[15rem]/screen:bottom-[calc(var(--nav-h,0px)+var(--hotline-h,0px))] wide:col-start-2 wide:mx-0 wide:px-0"
          >
            {pending ? (
              <div className="rounded-card bg-surface p-3 shadow-soft">
                <p role="status" className="font-semibold">Read the new draft above before sending.</p>
                <Button className="mt-2 w-full" onClick={() => approveIfUnchanged(pending)}>
                  <Icon name="send" className="size-5" />
                  Send this to my doctor
                </Button>
                <Button variant="quiet" className="w-full" onClick={() => setReview(null)}>
                  Not yet
                </Button>
              </div>
            ) : (
              approveButton
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
