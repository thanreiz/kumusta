"use client";

import { MoodFace } from "@/components/art";
import { Icon, eventIcon } from "@/components/icon";
import { Original, Swapped } from "@/components/swapped";
import { Card, Screen } from "@/components/ui";
import { swapped } from "@/lib/deidentify";
import { eventById } from "@/lib/events";
import { shareable } from "@/lib/notes";
import { useAppState } from "@/lib/store";
import { formatWhen } from "@/lib/time";

export default function AiView() {
  const state = useAppState();
  if (!state) return null;
  const entries = shareable(state);
  const withheld = state.entries.length - entries.length;

  return (
    <Screen title="What the AI sees" intro="Names and places are replaced. If one slipped through, remove that check-in in My notes.">
      {withheld ? <p className="text-sm text-muted">Not sent: {withheld}. You removed or muted {withheld === 1 ? "it" : "them"}.</p> : null}
      {entries.length === 0 ? <Card>No check-ins to send.</Card> : null}
      {entries.map((e) => {
        const title = eventById(e.eventId)?.title ?? "Check-in";
        const same = swapped(title) === title && swapped(e.line ?? "") === (e.line ?? "");
        return (
          <Card key={e.eventId} label={title}>
            <div className="flex items-center gap-2 text-xs text-muted">
              <Icon name={eventIcon(title)} className="size-5 text-accent" />
              <span className="flex-1">{formatWhen(e.at)}</span>
              <MoodFace tap={e.tap} className="size-7" />
              <span className="capitalize">{e.tap}</span>
            </div>
            {same ? (
              <div className="mt-2 text-sm wrap-anywhere">
                <h2 className="text-sm">{title}</h2>
                {e.line ? <p>{e.line}</p> : null}
                <p className="mt-1 text-xs text-muted">Nothing to replace. The AI sees this as it is.</p>
              </div>
            ) : (
              <div className="mt-2 grid gap-3 text-sm wrap-anywhere sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-semibold text-muted">You wrote</h2>
                  <p className="font-semibold">
                    <Original text={title} />
                  </p>
                  {e.line ? (
                    <p>
                      <Original text={e.line} />
                    </p>
                  ) : null}
                </div>
                <div className="rounded-btn bg-bg p-2">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                    <Icon name="shield" className="size-4" />
                    The AI sees
                  </h2>
                  <p className="font-semibold">
                    <Swapped text={title} />
                  </p>
                  {e.line ? (
                    <p>
                      <Swapped text={e.line} />
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
