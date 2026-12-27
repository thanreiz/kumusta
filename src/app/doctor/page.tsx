"use client";

import Link from "next/link";
import { Doodle } from "@/components/doodle";
import { Approved } from "@/components/doctor/approved";
import { Confirm, Finished } from "@/components/doctor/finish";
import { Header } from "@/components/doctor/header";
import { InviteForm, InviteOpen } from "@/components/doctor/invite";
import { Notice } from "@/components/doctor/notice";
import { Shell } from "@/components/doctor/shell";
import { Steps } from "@/components/doctor/steps";
import { Card } from "@/components/ui";
import { CLOSED_KEY, cancelInvite, useCare, type Care } from "@/lib/care";
import type { Approval, AppState } from "@/lib/state";
import { PATIENT } from "@/lib/session-types";
import { useAppState, useStored } from "@/lib/store";

const Page = ({ approval, nested, changed }: { approval: Approval | null; nested?: boolean; changed?: boolean }) =>
  approval ? (
    <Approved approval={approval} nested={nested} />
  ) : (
    <section aria-label="Waiting" className="flex flex-col items-center gap-3 rounded-card bg-card px-4 py-10 text-center">
      <Doodle name="sitting-reading" />
      <h2 className="text-xl">{changed ? `${PATIENT} changed the notes. Waiting for a new OK.` : "Waiting for the patient"}</h2>
      <p className="max-w-[34ch] text-muted">Nothing is shown until the patient reviews their notes and approves them.</p>
    </section>
  );

/** This browser's own patient, when no patient is connected or the server cannot be reached. */
function SameDevice({ state, nested }: { state: AppState; nested?: boolean }) {
  const closed = useStored(CLOSED_KEY);
  return (
    <>
      <Page approval={state.approval} nested={nested} changed={state.everSent && !closed} />
      <p className="no-print text-sm">
        <Link href="/notes" className="inline-flex min-h-11 items-center text-muted underline">
          Back to the patient view
        </Link>
      </p>
    </>
  );
}

/** The approval that is the page's main content, if any. It then brings its own heading. */
function mainApproval({ session, reply, ended, stale }: Care, state: AppState) {
  if (!session) return state.consentAt ? state.approval : null;
  if (ended) return null;
  if (reply) return reply.status === "invited" ? null : reply.approval;
  return stale && state.consentAt ? state.approval : null;
}

function Detail({ care, state }: { care: Care; state: AppState }) {
  const { session, reply, ended, stale } = care;

  if (!session) {
    return state.consentAt ? (
      <>
        <SameDevice state={state} />
        <div className="no-print">
          <Card label="Invite">
            <InviteForm />
          </Card>
        </div>
      </>
    ) : (
      <Card label="No patient yet">
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <Doodle name="sitting-reading" />
          <p>No patient yet. Invite your patient to connect.</p>
          <InviteForm />
        </div>
      </Card>
    );
  }
  if (ended) {
    const card = (
      <div className="no-print">
        <Card label="Session ended">
          <p role="status" className="mb-3 text-sm">
            This session has ended. Invite your patient again.
          </p>
          <InviteForm />
        </Card>
      </div>
    );
    return state.approval ? (
      <>
        {card}
        <SameDevice state={state} nested />
      </>
    ) : (
      card
    );
  }
  if (!reply) {
    if (!stale) return <p role="status" className="rounded-card bg-card p-4 text-muted">Loading…</p>;
    return (
      <>
        <Notice last={false} />
        {state.consentAt ? <SameDevice state={state} /> : null}
      </>
    );
  }
  return (
    <>
      <Notice show={stale} last />
      {reply.status === "invited" ? (
        <>
          <div className="no-print">
            <InviteOpen key={session.inviteToken} inviteToken={session.inviteToken} />
          </div>
          <Steps reached={1} />
        </>
      ) : (
        <>
          <Page approval={reply.approval} changed={session.ready} />
          {reply.approval ? null : (
            <>
              <Steps reached={2} />
              <div className="no-print self-center text-center">
                <Confirm quiet action="End session" question={`End the session with ${PATIENT}? Anything sent, and the staff log, is deleted.`} run={cancelInvite} />
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

export default function Doctor() {
  const state = useAppState();
  const care = useCare();
  if (!state || !care) return <p role="status" className="p-6 text-center text-muted">Loading…</p>;
  const { session, reply, ended } = care;
  const inviting = session ? ended || reply?.status === "invited" : !state.consentAt;
  const step = !session ? "none" : ended ? "ended" : reply?.status;

  if (care.finished && !session && !state.approval) return <Finished />;

  const approval = mainApproval(care, state);
  return (
    <Shell current="patient" care={care} state={state} approval={approval}>
      {approval ? null : (
        <div className={inviting ? "no-print" : undefined}>
          <Header title={inviting ? "Invite Ana" : "Before the consult"} step={step} />
        </div>
      )}
      <Detail care={care} state={state} />
    </Shell>
  );
}
