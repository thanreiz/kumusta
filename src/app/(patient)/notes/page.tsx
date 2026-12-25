"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, HotlineBanner, Screen } from "@/components/ui";
import { MAX_LINE } from "@/lib/checkin";
import { eventById } from "@/lib/events";
import { allNotes, approve, consultAt, editLine, removeEntry, restoreEntry, reviewFrom, reviewOpen, setTopic, shareable } from "@/lib/notes";
import { toShared } from "@/lib/payload";
import type { AppState, Entry } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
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
      <p className="text-xs text-muted">
        {formatWhen(entry.at)} · {entry.tap}
      </p>
      <h3 className="font-semibold">{title}</h3>
      {draft === null ? (
        <p className="text-sm">{entry.line ?? <span className="text-muted">Nothing written.</span>}</p>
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
            className="w-full rounded-btn border border-line bg-surface p-2 text-base"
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
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          variant={isTopic ? "primary" : "secondary"}
          aria-pressed={isTopic}
          onClick={() => update((s) => setTopic(s, isTopic ? null : entry.eventId))}
        >
          {isTopic ? "★ I want to talk about this" : "☆ Let's talk about this"}
        </Button>
        {draft === null ? (
          <Button variant="quiet" className="px-2!" onClick={() => setDraft(entry.line ?? "")}>
            Edit
          </Button>
        ) : null}
        <Button variant="quiet" className="px-2!" onClick={() => update((s) => removeEntry(s, entry.eventId))}>
          Remove
        </Button>
      </div>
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
  const key = JSON.stringify({ shared, topicId: state.topicId });
  // The local draft is made on this device. Nothing is sent until the patient taps OK.
  const draft = makeStarters(shared, state.topicId);
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState<{ key: string; starters: Starter[] } | null>(null);
  const pending = review?.key === key ? review.starters : null;
  const starters = state.approval?.starters ?? pending ?? draft;
  const withheld = state.entries.length - shared.length;

  const send = async () => {
    setSending(true);
    const result = await requestStarters(shared, state.topicId);
    setSending(false);
    // Rewritten by the AI: the patient reads it first. Same as the draft: send it now.
    if (JSON.stringify(result) === JSON.stringify(draft)) approveIfUnchanged(result);
    else setReview({ key, starters: result });
  };
  const approveIfUnchanged = (result: Starter[]) =>
    update((s) => (JSON.stringify({ shared: toShared(shareable(s)), topicId: s.topicId }) === key ? approve(s, result) : s));
  const open = reviewOpen(state);

  return (
    <Screen title="Your notes for the consult" intro={`Your consult: ${formatWhen(consultAt)}. You have the last word: read, edit or remove.`}>
      <Card label="Draft talking points">
        <h2 className="font-semibold">Draft talking points</h2>
        {starters.length ? (
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm">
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
            ) : (
              <Button className="mt-2 w-full" disabled={!open || draft.length === 0 || sending} onClick={send}>
                {sending ? "Preparing…" : "Approve and show my doctor"}
              </Button>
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
      <p className="text-center text-sm">
        <Link href="/doctor" className="inline-flex min-h-11 items-center text-muted underline">
          Demo: open the doctor page
        </Link>
      </p>
      <HotlineBanner />
    </Screen>
  );
}
