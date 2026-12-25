"use client";

import Link from "next/link";
import { Icon } from "@/components/art";
import { Notice } from "@/components/doctor/notice";
import { Shell } from "@/components/doctor/shell";
import { Heading } from "@/components/focus";
import { Card } from "@/components/ui";
import { useCare, type Care } from "@/lib/care";
import { swapped } from "@/lib/deidentify";
import { eventById } from "@/lib/events";
import type { AppState, Log } from "@/lib/state";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

function List({ title, items, empty }: { title: string; items: Log[]; empty: string }) {
  return (
    <Card label={title}>
      <h2 className="font-semibold">{title}</h2>
      <div aria-live="polite">
        {items.length === 0 ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Icon name="check" className="size-5 shrink-0 text-accent" />
            {empty}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {items.map((l, i) => (
              <li key={i} className="rounded-btn border border-line p-2">
                Ana · {formatWhen(l.at)} · {eventById(l.eventId) ? `check-in after “${swapped(eventById(l.eventId)!.title)}”` : l.eventId === "phq" ? "depression questionnaire" : l.eventId === "about" ? "their own words at the start" : "an edit to a learned pattern"}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

const Logs = ({ alerts, requests }: { alerts: Log[]; requests: Log[] }) => (
  <>
    <List title="Clinic alerts (most serious)" items={alerts} empty="No alerts." />
    <List title="Reach-out requests (patient said yes)" items={requests} empty="No requests." />
  </>
);

function Body({ care, state }: { care: Care; state: AppState }) {
  const { session, reply, ended, stale } = care;
  const local = state.consentAt ? <Logs alerts={state.alerts} requests={state.requests} /> : null;
  if (!session) return <Logs alerts={state.alerts} requests={state.requests} />;
  if (ended) {
    return (
      <>
        <Card label="Session ended">
          <p role="status" className="text-sm">
            This demo session has ended. Invite your patient again.
          </p>
          <Link href="/doctor" className="inline-flex min-h-11 items-center text-sm text-accent underline">
            Go to the doctor page
          </Link>
        </Card>
        {local}
      </>
    );
  }
  if (reply) {
    return (
      <>
        <Notice show={stale} last />
        {reply.status === "invited" && local ? local : <Logs alerts={reply.alerts} requests={reply.requests} />}
      </>
    );
  }
  if (!stale) return <p role="status" className="text-muted">Loading…</p>;
  return (
    <>
      <Notice last={false} />
      {local}
    </>
  );
}

export default function Staff() {
  const state = useAppState();
  const care = useCare();
  if (!state || !care) return <p role="status" className="p-6 text-center text-muted">Loading…</p>;
  return (
    <Shell current="staff" care={care} state={state}>
      <div>
        <Heading className="text-2xl font-bold md:text-[28px]">Clinic staff log</Heading>
        <p className="mt-1 text-sm text-muted">Demo view. Ana is made up, and nobody is contacted.</p>
      </div>
      <Body care={care} state={state} />
    </Shell>
  );
}
