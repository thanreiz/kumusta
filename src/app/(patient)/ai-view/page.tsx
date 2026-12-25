"use client";

import { Icon, MoodFace, eventIcon } from "@/components/art";
import { Original, Swapped } from "@/components/swapped";
import { Card, HotlineBanner, Screen } from "@/components/ui";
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
    <Screen title="What the AI sees" intro="This is the version without names and places. Replaced parts are highlighted. If something slipped through, remove the entry in your notes.">
      {withheld ? <p className="text-sm text-muted">{withheld} check-in(s) will not be sent because you removed or muted them.</p> : null}
      {entries.length === 0 ? <Card>No check-ins to send.</Card> : null}
      {entries.map((e) => {
        const title = eventById(e.eventId)?.title ?? "Check-in";
        return (
          <Card key={e.eventId} label={title}>
            <div className="flex items-center gap-2 text-xs text-muted">
              <Icon name={eventIcon(title)} className="size-5 text-accent" />
              <span className="flex-1">{formatWhen(e.at)}</span>
              <MoodFace tap={e.tap} className="size-7" />
              <span className="capitalize">{e.tap}</span>
            </div>
            <div className="mt-2 grid gap-3 text-sm wrap-anywhere sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-semibold text-muted">You wrote</h2>
                <p className="font-medium">
                  <Original text={title} />
                </p>
                {e.line ? (
                  <p>
                    <Original text={e.line} />
                  </p>
                ) : null}
              </div>
              <div className="rounded-btn bg-bg p-2">
                <h2 className="text-xs font-semibold text-muted">The AI sees</h2>
                <p className="font-medium">
                  <Swapped text={title} />
                </p>
                {e.line ? (
                  <p>
                    <Swapped text={e.line} />
                  </p>
                ) : null}
              </div>
            </div>
          </Card>
        );
      })}
      <HotlineBanner />
    </Screen>
  );
}
