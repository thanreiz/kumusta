"use client";

import Link from "next/link";
import { Approved } from "@/components/doctor/approved";
import { InviteForm, InviteOpen } from "@/components/doctor/invite";
import { Notice } from "@/components/doctor/notice";
import { Card } from "@/components/ui";
import { useCare, type Care } from "@/lib/care";
import { consultAt } from "@/lib/notes";
import { DOCTOR, PATIENT } from "@/lib/session-types";
import type { Approval, AppState } from "@/lib/state";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

const labels = { invited: "Invited", connected: "Connected, no notes yet", ready: "Notes ready" };

function status({ session, reply, ended, stale }: Care, local: AppState) {
  if (!session) return local.approval ? labels.ready : "Not invited yet";
  if (ended) return "Session ended";
  if (reply) return labels[reply.status];
  return stale ? "Status unknown" : "Checking…";
}

const Page = ({ approval }: { approval: Approval | null }) =>
  approval ? (
    <Approved approval={approval} />
  ) : (
    <Card label="Waiting">
      <h2 className="font-semibold">Waiting for the patient</h2>
      <p className="mt-1 text-sm text-muted">Nothing is shown until the patient reviews their notes and approves them.</p>
    </Card>
  );

/** This browser's own patient, when no patient is connected or the server cannot be reached. */
const SameDevice = ({ state }: { state: AppState }) => (
  <>
    <Page approval={state.approval} />
    <p className="no-print text-sm">
      <Link href="/notes" className="inline-flex min-h-11 items-center text-muted underline">
        Back to the patient view (demo)
      </Link>
    </p>
  </>
);

function Detail({ care, state }: { care: Care; state: AppState }) {
  const { session, reply, ended, stale } = care;

  if (!session) {
    return state.consentAt ? (
      <>
        <SameDevice state={state} />
        <InviteForm />
      </>
    ) : (
      <Card label="No patient yet">
        <p className="mb-3 text-sm">No patient yet. Invite your patient to connect.</p>
        <InviteForm />
      </Card>
    );
  }
  if (ended) {
    const card = (
      <Card label="Session ended">
        <p role="status" className="mb-3 text-sm">
          This demo session has ended. Invite your patient again.
        </p>
        <InviteForm />
      </Card>
    );
    return state.approval ? (
      <>
        {card}
        <SameDevice state={state} />
      </>
    ) : (
      card
    );
  }
  if (!reply) {
    if (!stale) return <p role="status" className="text-muted">Loading…</p>;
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
          <InviteOpen key={session.inviteToken} inviteToken={session.inviteToken} />
          {state.approval ? <SameDevice state={state} /> : null}
        </>
      ) : (
        <Page approval={reply.approval} />
      )}
    </>
  );
}

export default function Doctor() {
  const state = useAppState();
  const care = useCare();
  if (!state || !care) return <p role="status" className="p-6 text-center text-muted">Loading…</p>;

  return (
    <>
      <header className="no-print flex items-center justify-between border-b border-line bg-surface px-4 py-3">
        <span className="font-bold text-accent">Kumusta</span>
        <span className="text-sm">{DOCTOR}</span>
      </header>
      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-4 px-4 py-6 md:grid-cols-[16rem_minmax(0,1fr)] print:block print:p-0">
        <nav aria-label="Patients" className="no-print">
          <h2 className="mb-2 text-sm font-semibold text-muted">Patients</h2>
          <ul>
            <li className="rounded-card border border-accent bg-accent-soft p-3">
              <p className="font-semibold">{PATIENT}</p>
              <p className="text-xs text-muted">Made-up patient</p>
              <p role="status" className="mt-1 text-sm">
                {status(care, state)}
              </p>
            </li>
          </ul>
        </nav>
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <h1 className="text-2xl font-bold">Before the consult</h1>
            <p className="mt-1 text-sm text-muted">
              {PATIENT} (made-up patient) · consult {formatWhen(consultAt)}
            </p>
          </div>
          <Detail care={care} state={state} />
        </div>
      </main>
    </>
  );
}
