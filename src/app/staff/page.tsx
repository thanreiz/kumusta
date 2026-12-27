"use client";

import Link from "next/link";
import { Notice } from "@/components/doctor/notice";
import { Shell } from "@/components/doctor/shell";
import type { IconName } from "@/components/icon";
import { Ease } from "@/components/ease";
import { Card, IconHeading } from "@/components/ui";
import { staffLogs, useCare, type Care } from "@/lib/care";
import { swapped } from "@/lib/deidentify";
import { eventById } from "@/lib/events";
import type { AppState, Log } from "@/lib/state";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

const sourceOf = (l: Log) => {
  const event = eventById(l.eventId);
  if (event) return `Check-in after “${swapped(event.title)}”`;
  if (l.eventId === "phq") return "Depression questionnaire";
  if (l.eventId === "about") return "Their own words at the start";
  return "An edit to a learned pattern";
};

function List({ title, hint, icon, items, empty }: { title: string; hint: string; icon: IconName; items: Log[]; empty: string }) {
  return (
    <Card label={title}>
      <IconHeading icon={icon}>{title}</IconHeading>
      <p className="mt-1 text-sm text-muted">{hint}</p>
      <Ease>
        <div aria-live="polite">
          {items.length === 0 ? (
            <p className="mt-3 text-base">{empty}</p>
          ) : (
            <ul className="slides mt-3 flex flex-col divide-y divide-line">
              {items.map((l, i) => (
                <li
                  key={i}
                  className="flex min-h-11 flex-col justify-center py-1.5"
                >
                  <span className="font-semibold">{sourceOf(l)}</span>
                  <span className="text-sm text-muted">
                    Ana · {formatWhen(l.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Ease>
    </Card>
  );
}

const Logs = ({ alerts, requests }: { alerts: Log[]; requests: Log[] }) => (
  <div className="grid gap-4 wide:grid-cols-2 wide:items-start">
    <List
      title="Clinic alerts"
      hint="The most serious lines"
      icon="warning"
      items={alerts}
      empty="No alerts logged. Kumusta can miss things."
    />
    <List
      title="Reach-out requests"
      hint="Ana said yes to a call"
      icon="callback"
      items={requests}
      empty="No requests logged."
    />
  </div>
);

const Fact = () => (
  <Card label="Where this log stands">
    <p className="text-lg font-semibold">
      No clinic is connected yet, so nobody is contacted.
    </p>
  </Card>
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
            This session has ended. Invite your patient again.
          </p>
          <Link
            href="/doctor"
            className="inline-flex min-h-11 items-center text-sm text-accent underline"
          >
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
  if (!stale) {
    return (
      <Card>
        <p role="status" className="text-muted">
          Loading…
        </p>
      </Card>
    );
  }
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
  if (!state || !care)
    return (
      <p role="status" className="p-6 text-center text-muted">
        Loading…
      </p>
    );
  return (
    <Shell current="staff" care={care} state={state} title="Clinic staff log">
      <Fact />
      <Body care={care} state={state} />
    </Shell>
  );
}
