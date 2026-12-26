"use client";

import Link from "next/link";
import { StaffHeader } from "@/components/doctor/header";
import { Notice } from "@/components/doctor/notice";
import { Shell } from "@/components/doctor/shell";
import { Icon, type IconName } from "@/components/icon";
import { Card, IconHeading } from "@/components/ui";
import { staffLogs, useCare, type Care } from "@/lib/care";
import { swapped } from "@/lib/deidentify";
import { eventById } from "@/lib/events";
import type { AppState, Log } from "@/lib/state";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

function List({ title, icon, items, empty }: { title: string; icon: IconName; items: Log[]; empty: string }) {
  return (
    <Card label={title}>
      <IconHeading icon={icon}>{title}</IconHeading>
      <div aria-live="polite">
        {items.length === 0 ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Icon name="checkin" className="size-5 text-accent" />
            {empty}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {items.map((l, i) => (
              <li key={i} className="border-line py-2 not-first:border-t">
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
    <List title="Clinic alerts (most serious)" icon="warning" items={alerts} empty="No alerts." />
    <List title="Reach-out requests (patient said yes)" icon="callback" items={requests} empty="No requests." />
  </>
);

function Body({ care, state }: { care: Care; state: AppState }) {
  const { session, reply, ended, stale } = care;
  const logs = <Logs {...staffLogs(care, state)} />;
  const local = state.consentAt ? logs : null;
  if (!session) return logs;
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
        {logs}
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
      <StaffHeader />
      <Body care={care} state={state} />
    </Shell>
  );
}
