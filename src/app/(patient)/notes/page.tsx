"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, MoodFace, eventIcon } from "@/components/art";
import { Button, Card, HotlineBanner, Screen } from "@/components/ui";
import { MAX_LINE } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { allNotes, approve, consultAt, editLine, removeEntry, restoreEntry, reviewFrom, reviewOpen, setAbout, setTopic, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import type { AppState, Entry } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { connectionId } from "@/lib/sync";
import { formatDay, formatWhen } from "@/lib/time";
import { deleteScore } from "@/lib/phq";
import { isMuted, unmute } from "@/lib/topics";
import { requestStarters } from "@/lib/request-starters";
import { makeStarters, type Starter } from "@/lib/starters";

function Note({ entry, removed, isTopic }: { entry: Entry; removed: boolean; isTopic: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const title = eventById(entry.eventId)?.title ?? "Check-in";

  if (removed) {
    return (
      <Card label={title} tone="dashed">
        <p className="text-sm text-muted">Removed: {title}. Your doctor and the AI will not see it.</p>
        <Button variant="quiet" className="px-0!" onClick={() => update((s) => restoreEntry(s, entry.eventId))}>
          Undo
        </Button>
      </Card>
    );
  }

  return (
    <Card label={title} tone={isTopic ? "marked" : "plain"}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <Icon name={eventIcon(title)} />
        </span>
        <div className="min-w-0 flex-1 basis-32">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-xs text-muted">{formatWhen(entry.at)}</p>
        </div>
        <div className="flex flex-col items-center text-xs text-muted">
          <MoodFace tap={entry.tap} />
          <span className="capitalize">{entry.tap}</span>
        </div>
      </div>
      {draft === null ? (
        <p className="mt-2 wrap-anywhere">{entry.line ?? <span className="text-muted">Nothing written.</span>}</p>
      ) : (
        <div>
          <label htmlFor={`edit-${entry.eventId}`} className="sr-only">
            Edit the line
          </label>
          <textarea
            id={`edit-${entry.eventId}`}
            autoFocus
            rows={3}
            maxLength={MAX_LINE}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-btn border border-field bg-surface p-2 text-base"
          />
          <Button
            className="mr-2"
            onClick={() => {
              update((s) => editLine(s, entry.eventId, draft));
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
          className="px-3!"
          variant={isTopic ? "primary" : "secondary"}
          aria-pressed={isTopic}
          onClick={() => update((s) => setTopic(s, isTopic ? null : entry.eventId))}
        >
          <span className="flex items-center gap-1.5">
            <Icon name="star" filled={isTopic} className="size-4" />
            {isTopic ? "I want to talk about this" : "Let's talk about this"}
          </span>
        </Button>
        {draft === null ? (
          <Button variant="quiet" className="px-1.5! py-0! text-xs!" onClick={() => setDraft(entry.line ?? "")}>
            <span className="flex flex-col items-center gap-0.5">
              <Icon name="pencil" className="size-5" />
              Edit
            </span>
          </Button>
        ) : null}
        <Button variant="quiet" className="px-1.5! py-0! text-xs!" onClick={() => update((s) => removeEntry(s, entry.eventId))}>
          <span className="flex flex-col items-center gap-0.5">
            <Icon name="trash" className="size-5" />
            Remove
          </span>
        </Button>
      </div>
    </Card>
  );
}

function About({ text }: { text: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Card label="In your own words">
      <h2 className="font-semibold">In your own words</h2>
      {draft === null ? (
        <>
          {text ? <p className="mt-1 wrap-anywhere">{text}</p> : null}
          <Button variant="quiet" className="px-0!" onClick={() => setDraft(text)}>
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
            className="mt-1 w-full rounded-btn border border-field bg-surface p-2 text-base"
          />
          <Button
            className="mr-2"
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
  const approveIfUnchanged = (result: Starter[]) =>
    update((s) => (JSON.stringify({ shared: toShared(shareable(s)), topicId: s.topicId, about: s.about }) === key ? approve(s, result) : s));
  const open = reviewOpen(state);
  const approveButton = (
    <Button className="min-h-14 w-full text-base!" disabled={!open || draft.length === 0 || sending} onClick={send}>
      {sending ? "Preparing…" : "Approve and show my doctor"}
    </Button>
  );

  return (
    <Screen title="Your notes for the consult" intro={`Your consult: ${formatWhen(consultAt)}. You have the last word: read, edit or remove.`}>
      <Card label="Draft talking points">
        <h2 className="font-semibold">Draft talking points</h2>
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
          This version has no names or places. <Link href="/ai-view" className="inline-flex min-h-11 items-center underline">See what was replaced.</Link>
        </p>
      </Card>

      <About text={state.about ?? ""} />

      <h2 className="font-semibold">Check-ins ({notes.length})</h2>
      {notes.length === 0 ? <Card>You have no check-ins yet.</Card> : null}
      {notes.filter((e) => !isMuted(state, e.eventId)).map((e) => (
        <Note key={e.eventId} entry={e} removed={state.removed.includes(e.eventId)} isTopic={state.topicId === e.eventId} />
      ))}

      {state.scores.length ? (
        <Card label="Questionnaire answers">
          <h2 className="font-semibold">Questionnaire answers</h2>
          <p className="text-xs text-muted">Your doctor sees the latest and previous totals once you approve.</p>
          <ul>
            {state.scores.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 text-sm">
                PHQ-{x.form}, {formatDay(x.at)}
                <Button variant="quiet" onClick={() => update((s) => deleteScore(s, x.id))}>
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {state.muted.length ? (
        <Card label="Never bring up">
          <h2 className="font-semibold">Never bring up</h2>
          <p className="text-xs text-muted">I won&apos;t ask about these, and their check-ins are not sent.</p>
          <ul>
            {state.muted.map((t) => (
              <li key={t} className="flex items-center justify-between gap-2 text-sm capitalize">
                {t}
                <Button variant="quiet" onClick={() => update((s) => unmute(s, t))}>
                  Undo
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card label="Send to your doctor">
        {state.approval ? (
          <p role="status" className="font-medium text-accent">
            Sent to your doctor, as you approved it. If you change anything, it is withdrawn until you send again.
          </p>
        ) : (
          <>
            <p className="text-sm">
              Your doctor has not seen anything yet. {withheld ? `Left out: ${withheld}. Your doctor sees the number, not the content.` : ""}
            </p>
            {pending ? (
              <>
                <p role="status" className="mt-2 text-sm font-medium">Read the new draft above before sending.</p>
                <Button className="mt-2 w-full" onClick={() => approveIfUnchanged(pending)}>
                  Send this to my doctor
                </Button>
                <Button variant="quiet" className="w-full" onClick={() => setReview(null)}>
                  Not yet
                </Button>
              </>
            ) : open ? null : (
              <div className="mt-2">{approveButton}</div>
            )}
            {!open ? (
              <>
                <p className="mt-2 text-xs text-muted">You can send this from {formatWhen(reviewFrom())}.</p>
                <Button variant="secondary" className="mt-2 w-full" onClick={() => update((s) => ({ ...s, now: reviewFrom() }))}>
                  Demo: jump to the evening before the consult
                </Button>
              </>
            ) : null}
          </>
        )}
      </Card>
      {open && !state.approval && !pending ? <div className="sticky bottom-[calc(var(--nav-h,4.0625rem)+0.4375rem)] z-10">{approveButton}</div> : null}
      <p className="text-center text-sm">
        <Link href="/doctor" className="inline-flex min-h-11 items-center text-muted underline">
          Demo: open the doctor page
        </Link>
      </p>
      <HotlineBanner />
    </Screen>
  );
}
