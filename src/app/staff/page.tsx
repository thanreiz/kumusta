"use client";

import { Card, Screen } from "@/components/ui";
import { swapped } from "@/lib/deidentify";
import { eventById } from "@/lib/events";
import type { Log } from "@/lib/state";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

function List({ title, items, empty }: { title: string; items: Log[]; empty: string }) {
  return (
    <Card label={title}>
      <h2 className="font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-1 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {items.map((l, i) => (
            <li key={i} className="rounded-btn border border-line p-2">
              Ana · {formatWhen(l.at)} · {eventById(l.eventId) ? `check-in after “${swapped(eventById(l.eventId)!.title)}”` : l.eventId === "phq" ? "depression questionnaire" : "an edit to a learned pattern"}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Staff() {
  const state = useAppState();
  if (!state) return <p role="status" className="p-6 text-center text-muted">Loading…</p>;
  return (
    <Screen title="Clinic staff log" intro="Demo view. Ana is made up; nothing here is sent anywhere." wide>
      <List title="Clinic alerts (most serious)" items={state.alerts} empty="No alerts." />
      <List title="Reach-out requests (patient said yes)" items={state.requests} empty="No requests." />
    </Screen>
  );
}
