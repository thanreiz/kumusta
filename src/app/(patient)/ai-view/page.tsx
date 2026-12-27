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
      {entries.map((e, i) => {
        const title = eventById(e.eventId)?.title ?? "Check-in";
        const same = swapped(title) === title && swapped(e.line ?? "") === (e.line ?? "");
        // After its card has slid in.
        const delay = 450 + Math.min(i, 6) * 55;
        return (
          <Card key={e.eventId} label={title}>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Icon name={eventIcon(title)} className="size-5" />
              </span>
              <span className="flex-1">{formatWhen(e.at)}</span>
              <MoodFace tap={e.tap} className="size-7" />
              <span className="capitalize">{e.tap}</span>
            </div>
            {same ? (
              <div className="mt-2 wrap-anywhere">
                <h2 className="text-base">{title}</h2>
                {e.line ? <p>{e.line}</p> : null}
                <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
                  <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-accent" />
                  Nothing to replace. The AI sees this as it is.
                </p>
              </div>
            ) : (
              <div className="mt-2 flex flex-col gap-3 wrap-anywhere">
                <div>
                  <h2 className="text-xs font-normal! text-muted">You wrote</h2>
                  <p className="font-semibold">
                    <Original text={title} />
                  </p>
                  {e.line ? (
                    <p>
                      <Original text={e.line} />
                    </p>
                  ) : null}
                </div>
                <div className="rounded-field bg-bg p-3">
                  <h2 className="flex items-center gap-1.5 text-xs font-normal! text-accent">
                    <Icon name="shield" className="size-4" />
                    The AI sees
                  </h2>
                  <p className="font-semibold">
                    <Swapped text={title} delay={delay} />
                  </p>
                  {e.line ? (
                    <p>
                      <Swapped text={e.line} delay={delay + 110} />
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
