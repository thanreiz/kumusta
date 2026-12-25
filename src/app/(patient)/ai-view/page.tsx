"use client";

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
    <Screen title="Nakikita ng AI" intro="Ito ang version na walang pangalan at lugar. Naka-highlight ang pinalitan. Kung may nakalusot, tanggalin mo ang entry sa mga note mo.">
      {withheld ? <p className="text-sm text-muted">{withheld} check-in ang hindi ipapadala dahil tinanggal o itinago mo.</p> : null}
      {entries.length === 0 ? <Card>Walang check-in na ipapadala.</Card> : null}
      {entries.map((e) => {
        const title = eventById(e.eventId)?.title ?? "Check-in";
        return (
          <Card key={e.eventId} label={title}>
            <p className="text-xs text-muted">
              {formatWhen(e.at)} · {e.tap}
            </p>
            <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-semibold text-muted">Sinulat mo</h2>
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
                <h2 className="text-xs font-semibold text-muted">Ang nakikita ng AI</h2>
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
