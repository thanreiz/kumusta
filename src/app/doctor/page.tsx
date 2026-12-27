"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Doodle } from "@/components/doodle";
import { Approved } from "@/components/doctor/approved";
import { Confirm, Finished } from "@/components/doctor/finish";
import { ClosedRow, InviteForm, InviteOpen } from "@/components/doctor/invite";
import { Notice } from "@/components/doctor/notice";
import { Shell } from "@/components/doctor/shell";
import { Card } from "@/components/ui";
import { CLOSED_KEY, cancelInvite, useCare, type Care } from "@/lib/care";
import type { Approval, AppState } from "@/lib/state";
import { PATIENT } from "@/lib/session-types";
import { useAppState, useStored } from "@/lib/store";

/** Every state of this page, named once. The title and the focus step come from here. */
const views = {
  new: "Invite Ana",
  idle: "No notes yet",
  ready: "Before you see Ana",
  invited: "Ana is invited",
  connected: "Ana is connected",
  changed: "Ana changed the notes",
  ended: "This session has ended",
  loading: "Before you see Ana",
} as const;
type Kind = keyof typeof views;
type View = { kind: Kind; title: string; step: Kind };

const view = (kind: Kind): View => ({ kind, title: views[kind], step: kind });

/** On this device alone, a patient who sent notes and then changed them reads as "changed". */
function pick({ session, reply, ended }: Care, state: AppState, closed: boolean): View {
  if (!session) {
    if (!state.consentAt) return view("new");
    if (state.approval) return view("ready");
    return view(state.everSent && !closed ? "changed" : "idle");
  }
  if (ended) return view("ended");
  if (!reply) return view("loading");
  if (reply.status === "invited") return view("invited");
  if (reply.approval) return view("ready");
  return view(session.ready ? "changed" : "connected");
}

/** The approval that is the page's main content, if any. Shell counts its check-ins. */
function mainApproval({ session, reply, ended, stale }: Care, state: AppState) {
  if (!session) return state.consentAt ? state.approval : null;
  if (ended) return null;
  if (reply) return reply.status === "invited" ? null : reply.approval;
  return stale && state.consentAt ? state.approval : null;
}

const Waiting = ({ children }: { children: ReactNode }) => (
  <section aria-label="Waiting" className="flex flex-col items-center gap-3 rounded-card bg-card px-4 py-10 text-center shadow-soft">
    <Doodle name="sitting-reading" />
    {children}
  </section>
);

const WaitingForPatient = () => (
  <Waiting>
    <h2 className="text-xl">Waiting for the patient</h2>
    <p className="max-w-[34ch] text-muted">Nothing is shown until the patient reviews their notes and approves them.</p>
  </Waiting>
);

const ChangedNotes = () => (
  <Waiting>
    <p className="max-w-[34ch] text-lg">You see them again when {PATIENT} approves the new version.</p>
  </Waiting>
);

const BackToPatient = () => (
  <p className="no-print text-sm">
    <Link href="/notes" className="inline-flex min-h-11 items-center text-muted underline">
      Back to the patient view
    </Link>
  </p>
);

/** The tour links straight to the invite. A link inside the app sets the address after the first render, so this reads it once the row is on the page. */
function openForTour(row: HTMLDetailsElement | null) {
  if (row && window.location.hash === "#invite") row.open = true;
}

const AnotherPhone = () => (
  <div className="no-print">
    <ClosedRow label={`Is ${PATIENT} on another phone?`} ref={openForTour}>
      <InviteForm />
    </ClosedRow>
  </div>
);

const counts = (a: Approval) => `${a.entries.length} shared, ${a.removedCount} withheld`;

function Body({ kind, care, state }: { kind: Kind; care: Care; state: AppState }) {
  const { session, stale } = care;
  const approval = mainApproval(care, state);
  const notice = session ? <Notice show={stale} last /> : null;

  switch (kind) {
    case "new":
      return (
        <Card label="No patient yet">
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Doodle name="sitting-reading" />
            <p>No patient yet. Invite your patient to connect.</p>
            <InviteForm />
          </div>
        </Card>
      );
    case "idle":
    case "changed":
    case "ready":
      return (
        <>
          {notice}
          {approval ? <Approved approval={approval} /> : kind === "changed" ? <ChangedNotes /> : <WaitingForPatient />}
          {session ? null : (
            <>
              <AnotherPhone />
              <BackToPatient />
            </>
          )}
          {kind === "changed" && session ? <EndSession /> : null}
        </>
      );
    case "invited":
      return (
        <>
          {notice}
          <div className="no-print">
            <InviteOpen key={session!.inviteToken} inviteToken={session!.inviteToken} />
          </div>
        </>
      );
    case "connected":
      return (
        <>
          {notice}
          <WaitingForPatient />
          <EndSession />
        </>
      );
    case "ended":
      return (
        <>
          <div className="no-print">
            <Card label="Session ended">
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <p role="status">Invite your patient again.</p>
                <InviteForm />
              </div>
            </Card>
          </div>
          {state.approval ? (
            <div className="no-print">
              <ClosedRow label={`The last notes on this device · ${counts(state.approval)}`}>
                {/* The cards are white, so they sit on the page's colour here too. */}
                <div className="-mx-4 flex flex-col gap-4 bg-bg pt-4 wide:-mx-5">
                  <Approved approval={state.approval} />
                </div>
              </ClosedRow>
            </div>
          ) : null}
        </>
      );
    case "loading":
      if (!stale) {
        return (
          <p role="status" className="rounded-card bg-card p-4 text-muted shadow-soft">
            Loading…
          </p>
        );
      }
      return (
        <>
          <Notice last={false} />
          {approval ? <Approved approval={approval} /> : null}
          {approval ? <BackToPatient /> : null}
        </>
      );
  }
}

function EndSession() {
  return (
    <div className="no-print w-full max-w-sm self-center text-center">
      <Confirm quiet action="End session" question={`End the session with ${PATIENT}? Anything sent, and the staff log, is deleted.`} run={cancelInvite} />
    </div>
  );
}

export default function Doctor() {
  const state = useAppState();
  const care = useCare();
  const closed = useStored(CLOSED_KEY);
  if (!state || !care) return <p role="status" className="p-6 text-center text-muted">Loading…</p>;
  if (care.finished && !care.session && !state.approval) return <Finished />;

  const { kind, title, step } = pick(care, state, !!closed);
  return (
    <Shell current="patient" care={care} state={state} approval={mainApproval(care, state)} title={title} step={step}>
      <Body kind={kind} care={care} state={state} />
    </Shell>
  );
}
