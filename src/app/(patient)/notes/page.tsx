"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MoodFace, Parol } from "@/components/art";
import { DemoNext } from "@/components/demo-next";
import { Heading, focusOn } from "@/components/focus";
import { Icon } from "@/components/icon";
import { Button, Card, IconHeading, Screen, buttonClass, fieldClass } from "@/components/ui";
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
import { formatDay, formatWhen } from "@/lib/time";
import { deleteScore } from "@/lib/phq";
import { isMuted, unmute } from "@/lib/topics";
import { requestStarters } from "@/lib/request-starters";
import { makeStarters, type Starter } from "@/lib/starters";

const taps: Tap[] = ["good", "okay", "hard"];

const statusLines = {
  unsent: `Not sent yet. ${DOCTOR} has not seen anything.`,
  sending: `Not sent yet. We can't reach our server, so we'll keep trying.`,
  sent: `Sent to ${DOCTOR}.`,
  "taking-back": `Not taken back yet. This device is offline or can't reach our server, so ${DOCTOR} may still see the earlier notes.`,
  back: `Taken back. ${DOCTOR} can't see your notes until you send again.`,
};

/** Takes the page over right after sending, so the answer is in view without scrolling. */
function Sent({ count, pending, waiting, onBack }: { count: number; pending: boolean; waiting: boolean; onBack: () => void }) {
  useTop();
  const router = useRouter();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <Parol className="w-32" />
        <Heading step={waiting ? "waiting" : pending ? "sending" : "sent"} className="text-2xl">
          {waiting ? "Not sent yet." : pending ? "Sending…" : `Sent to ${DOCTOR}.`}
        </Heading>
        <p className="max-w-[34ch] text-muted">
          {waiting
            ? "We can't reach our server. Keep Kumusta open and we'll keep trying."
            : pending
              ? "Keep Kumusta open for a moment."
            : `${count} ${count === 1 ? "check-in" : "check-ins"}, with names and places replaced. Change anything and it comes back to you.`}
        </p>
        <Button variant="secondary" onClick={onBack}>
          Back to my notes
        </Button>
      </div>
      <DemoNext text="Now be the doctor." action="Next: Dr. Lim’s page" onNext={() => router.push("/doctor")} />
    </main>
  );
}

const iconButton = "inline-flex size-11 shrink-0 items-center justify-center rounded-btn text-muted hover:bg-accent-soft hover:text-ink";

function Note({ entry, removed, isTopic }: { entry: Entry; removed: boolean; isTopic: boolean }) {
  const [draft, setDraft] = useState<{ line: string; tap: Tap } | null>(null);
  const title = eventById(entry.eventId)?.title ?? "Check-in";

  if (removed) {
    return (
      <Card label={title} tone="dashed">
        <p className="text-sm text-muted">Removed: {title}. No one else will see it.</p>
        <Button variant="quiet" className="justify-start! px-0!" onClick={() => update((s) => restoreEntry(s, entry.eventId))}>
          <Icon name="undo" className="size-5" />
          Undo
        </Button>
      </Card>
    );
  }

  return (
    <Card label={title} tone={isTopic ? "marked" : "plain"}>
      <div className="flex flex-wrap gap-3">
        <span className="flex w-11 shrink-0 flex-col items-center text-xs font-semibold capitalize">
          <MoodFace tap={entry.tap} />
          {entry.tap}
        </span>
        <div className="min-w-0 flex-1 basis-32">
          <h3 className="text-lg wrap-anywhere">{title}</h3>
          <p className="text-xs text-muted">{formatWhen(entry.at)}</p>
          {draft === null && entry.line ? <p className="mt-1 wrap-anywhere">{entry.line}</p> : null}
        </div>
      </div>
      {draft === null ? null : (
        <div className="mt-2">
          <div role="group" aria-label="How it felt" className="mb-2 grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-2">
            {taps.map((tap) => (
              <button
                key={tap}
                type="button"
                aria-pressed={draft.tap === tap}
                className={`flex min-h-11 flex-col items-center rounded-btn border-[1.5px] py-1 text-sm font-semibold ${draft.tap === tap ? "border-accent bg-accent-soft" : "border-field"}`}
                onClick={() => setDraft({ ...draft, tap })}
              >
                <MoodFace tap={tap} className="size-7" />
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
          <Button
            className="mt-2 mr-2"
            onClick={() => {
              update((s) => editLine(s, entry.eventId, draft.line, draft.tap));
              setDraft(null);
            }}
          >
            Save
          </Button>
          <Button variant="quiet" onClick={() => setDraft(null)}>
            Cancel
          </Button>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <Button
          className="mr-auto px-3! text-sm"
          variant={isTopic ? "primary" : "secondary"}
          aria-pressed={isTopic}
          onClick={() => update((s) => setTopic(s, isTopic ? null : entry.eventId))}
        >
          <Icon name="star" filled={isTopic} className="size-4.5" />
          Let&apos;s talk about this
        </Button>
        {draft === null ? (
          <button type="button" aria-label="Edit" className={iconButton} onClick={() => setDraft({ line: entry.line ?? "", tap: entry.tap })}>
            <Icon name="edit" className="size-5" />
          </button>
        ) : null}
        <button type="button" aria-label="Remove" className={iconButton} onClick={() => update((s) => removeEntry(s, entry.eventId))}>
          <Icon name="trash" className="size-5" />
        </button>
      </div>
    </Card>
  );
}

function About({ text }: { text: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Card label="In your own words">
      <IconHeading icon="quote">In your own words</IconHeading>
      {draft === null ? (
        <>
          {text ? <p className="mt-1 wrap-anywhere">{text}</p> : null}
          <Button variant="quiet" className="justify-start! px-0!" onClick={() => setDraft(text)}>
            <Icon name="edit" className="size-5" />
            {text ? "Edit" : "Add something"}
          </Button>
        </>
      ) : (
        <>
          <label htmlFor="edit-about" className="sr-only">
            In your own words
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
    </Card>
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
    <Button className="min-h-14 w-full" disabled={!open || draft.length === 0 || sending} onClick={send}>
      {sending ? null : <Icon name="send" className="size-5" />}
      {sending ? "Preparing…" : "Approve and show my doctor"}
    </Button>
  );

  if (justSent && state.approval) return <Sent count={state.approval.entries.length} waiting={status === "sending" && waiting} pending={status === "sending" && !waiting} onBack={() => setJustSent(false)} />;

  return (
    <Screen title="Your notes for the consult" intro={`Your consult: ${formatWhen(consultAt)}. Edit or remove anything.`}>
      <p role="status" className="font-semibold text-accent">
        {/* The doctor finished, or a day passed: the patient did not take anything back. */}
        {ended && !state.approval
          ? `Your session with ${DOCTOR} has ended. Your check-ins are still on this device.`
          : !waiting && status === "sending"
            ? "Not sent yet. Sending now."
            : !waiting && status === "taking-back"
              ? "Not taken back yet. Telling our server now."
              : statusLines[status]}
      </p>

      <Card label="Draft talking points">
        <IconHeading ref={heading} icon="talk" className="scroll-mt-4 text-lg">
          Draft talking points
        </IconHeading>
        {starters.length ? (
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm wrap-anywhere">
            {starters.map((s) => (
              <li key={s.text}>{s.text}</li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-sm text-muted">No check-ins to share yet.</p>
        )}
        <p className="mt-2 text-xs text-muted">
          Names and places are replaced. <Link href="/ai-view" className="inline-flex min-h-11 items-center underline">See what was replaced.</Link>
        </p>
      </Card>

      <About text={state.about ?? ""} />

      <h2 className="mt-4 text-xl">Check-ins ({notes.length})</h2>
      {notes.length === 0 ? <Card>You have no check-ins yet.</Card> : null}
      {notes.filter((e) => !isMuted(state, e.eventId)).map((e) => (
        <Note key={e.eventId} entry={e} removed={state.removed.includes(e.eventId)} isTopic={state.topicId === e.eventId} />
      ))}

      <Card label="Questionnaire answers">
        <IconHeading icon="clipboard">Questionnaire answers</IconHeading>
        <p className="text-xs text-muted">Your doctor sees only the last two totals.</p>
        <ul>
          {state.scores.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-2 text-sm">
              PHQ-{x.form}, {formatDay(x.at)}
              <Button variant="quiet" onClick={() => update((s) => deleteScore(s, x.id))}>
                <Icon name="trash" className="size-5" />
                Delete
              </Button>
            </li>
          ))}
        </ul>
        <Link href="/phq" className={`mt-2 ${buttonClass("secondary")}`}>
          Answer the short check
        </Link>
      </Card>

      {state.muted.length ? (
        <Card label="Never bring up">
          <IconHeading icon="mute">Never bring up</IconHeading>
          <p className="text-xs text-muted">I won&apos;t ask about these, and their check-ins are not sent.</p>
          <ul>
            {state.muted.map((t) => (
              <li key={t} className="flex items-center justify-between gap-2 text-sm capitalize">
                {t}
                <Button variant="quiet" onClick={() => update((s) => unmute(s, t))}>
                  <Icon name="undo" className="size-5" />
                  Undo
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {!state.approval && (withheld || !open) ? (
        <Card label="Send to your doctor">
          {withheld ? <p className="text-sm">Left out: {withheld}. Your doctor sees only the number.</p> : null}
          {open ? null : (
            <>
              <div className={withheld ? "mt-2" : undefined}>{approveButton}</div>
              <p className="mt-2 text-xs text-muted">You can send this from {formatWhen(reviewFrom())}.</p>
              <Button variant="secondary" className="mt-2 w-full" onClick={() => update((s) => ({ ...s, now: reviewFrom() }))}>
                Demo: jump to the evening before the consult
              </Button>
            </>
          )}
        </Card>
      ) : null}
      {open && !state.approval ? (
        <div data-approve className="z-10 @min-[15rem]/screen:sticky @min-[15rem]/screen:bottom-[calc(var(--nav-h,0px)+var(--hotline-h,0px)+0.5rem)]">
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
      <p className="text-center text-sm">
        <Link href="/doctor" className="inline-flex min-h-11 items-center text-muted underline">
          Demo: open the doctor page
        </Link>
      </p>
    </Screen>
  );
}
