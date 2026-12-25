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
        <p className="text-sm text-muted">Tinanggal: {title}. Hindi ito makikita ng doktor o ng AI.</p>
        <Button variant="quiet" className="px-0!" onClick={() => update((s) => restoreEntry(s, entry.eventId))}>
          Ibalik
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
        <p className="text-sm">{entry.line ?? <span className="text-muted">Walang sinulat.</span>}</p>
      ) : (
        <div>
          <label htmlFor={`edit-${entry.eventId}`} className="sr-only">
            Baguhin ang linya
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
            I-save
          </Button>
          <Button variant="quiet" onClick={() => setDraft(null)}>
            Huwag na
          </Button>
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          variant={isTopic ? "primary" : "secondary"}
          aria-pressed={isTopic}
          onClick={() => update((s) => setTopic(s, isTopic ? null : entry.eventId))}
        >
          {isTopic ? "★ Gusto kong pag-usapan" : "☆ Pag-usapan natin"}
        </Button>
        {draft === null ? (
          <Button variant="quiet" className="px-2!" onClick={() => setDraft(entry.line ?? "")}>
            Baguhin
          </Button>
        ) : null}
        <Button variant="quiet" className="px-2!" onClick={() => update((s) => removeEntry(s, entry.eventId))}>
          Tanggalin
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
    <Screen title="Mga note mo para sa consult" intro={`Consult mo: ${formatWhen(consultAt)}. Ikaw ang may huling salita: basahin, baguhin o tanggalin.`}>
      <Card label="Draft na pwedeng pag-usapan">
        <h2 className="font-semibold">Draft na pwedeng pag-usapan</h2>
        <p className="text-xs text-muted">Naka-English ito dahil para kay Doc.</p>
        {starters.length ? (
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm">
            {starters.map((s) => (
              <li key={s.text}>{s.text}</li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-sm text-muted">Wala pang maishe-share na check-in.</p>
        )}
        <p className="mt-2 text-xs text-muted">
          Walang pangalan at lugar ang version na ito. <Link href="/ai-view" className="inline-flex min-h-11 items-center underline">Tingnan kung ano ang pinalitan.</Link>
        </p>
      </Card>

      <h2 className="font-semibold">Mga check-in ({notes.length})</h2>
      {notes.length === 0 ? <Card>Wala ka pang check-in.</Card> : null}
      {notes.filter((e) => !isMuted(state, e.eventId)).map((e) => (
        <Note key={e.eventId} entry={e} removed={state.removed.includes(e.eventId)} isTopic={state.topicId === e.eventId} />
      ))}

      {state.scores.length ? (
        <Card label="Mga sagot sa tanong">
          <h2 className="font-semibold">Mga sagot sa tanong</h2>
          <p className="text-xs text-muted">Makikita ng doktor ang total ng pinakabago at ng nauna, kapag in-approve mo.</p>
          <ul>
            {state.scores.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 text-sm">
                PHQ-{x.form}, {formatDay(x.at)}
                <Button variant="quiet" onClick={() => update((s) => deleteScore(s, x.id))}>
                  Burahin
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {state.muted.length ? (
        <Card label="Hindi na babanggitin">
          <h2 className="font-semibold">Hindi na babanggitin</h2>
          <p className="text-xs text-muted">Hindi ko na itatanong ang mga ito, at hindi ipapadala ang check-in nila.</p>
          <ul>
            {state.muted.map((t) => (
              <li key={t} className="flex items-center justify-between gap-2 text-sm capitalize">
                {t}
                <Button variant="quiet" onClick={() => update((s) => unmute(s, t))}>
                  Ibalik
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card label="Ipadala sa doktor">
        {state.approval ? (
          <p role="status" className="font-medium text-accent">
            Naipadala na kay Doc ang version na in-approve mo. Kapag may binago ka, babawiin ito hanggang i-send mo ulit.
          </p>
        ) : (
          <>
            <p className="text-sm">
              Wala pang nakikita ang doktor mo. {withheld ? `Hindi isasama: ${withheld}. Makikita ng doktor ang bilang, hindi ang laman.` : ""}
            </p>
            {pending ? (
              <>
                <p role="status" className="mt-2 text-sm font-medium">Basahin ang bagong draft sa taas bago ipadala.</p>
                <Button className="mt-2 w-full" onClick={() => approveIfUnchanged(pending)}>
                  Ipadala ito kay Doc
                </Button>
                <Button variant="quiet" className="w-full" onClick={() => setReview(null)}>
                  Huwag muna
                </Button>
              </>
            ) : (
              <Button className="mt-2 w-full" disabled={!open || draft.length === 0 || sending} onClick={send}>
                {sending ? "Inihahanda…" : "Okay na, ipakita kay Doc"}
              </Button>
            )}
            {!open ? (
              <>
                <p className="mt-2 text-xs text-muted">Pwede itong i-send simula {formatWhen(reviewFrom())}.</p>
                <Button variant="secondary" className="mt-2 w-full" onClick={() => update((s) => ({ ...s, now: reviewFrom() }))}>
                  Demo: tumalon sa gabi bago ang consult
                </Button>
              </>
            ) : null}
          </>
        )}
      </Card>
      <p className="text-center text-sm">
        <Link href="/doctor" className="inline-flex min-h-11 items-center text-muted underline">
          Demo: buksan ang page ni Doc
        </Link>
      </p>
      <HotlineBanner />
    </Screen>
  );
}
