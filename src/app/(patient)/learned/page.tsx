"use client";

import { useState } from "react";
import { Button, Card, HotlineBanner, Screen } from "@/components/ui";
import { editPattern, forgetPattern, patterns, type Pattern } from "@/lib/learned";
import { update, useAppState } from "@/lib/store";

function Item({ pattern }: { pattern: Pattern }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Card label="Pattern">
      {draft === null ? (
        <p className="font-medium">{pattern.text}</p>
      ) : (
        <>
          <label htmlFor={pattern.id} className="sr-only">
            Baguhin
          </label>
          <textarea
            id={pattern.id}
            autoFocus
            rows={2}
            maxLength={200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-btn border border-line bg-surface p-2 text-base"
          />
        </>
      )}
      <p className="text-xs text-muted">Batay sa {pattern.count} check-in.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {draft === null ? (
          <Button variant="secondary" onClick={() => setDraft(pattern.text)}>
            Baguhin
          </Button>
        ) : (
          <Button
            onClick={() => {
              update((s) => editPattern(s, pattern.id, draft));
              setDraft(null);
            }}
          >
            I-save
          </Button>
        )}
        <Button variant="quiet" onClick={() => update((s) => forgetPattern(s, pattern.id))}>
          Kalimutan
        </Button>
      </div>
    </Card>
  );
}

export default function Learned() {
  const state = useAppState();
  if (!state) return null;
  const list = patterns(state);
  return (
    <Screen title="Natutunan ni Kumusta" intro="Ikaw lang ang nakakakita nito. Hindi ito napupunta sa doktor o sa AI. Baguhin o burahin ang mali.">
      {list.length ? list.map((p) => <Item key={p.id} pattern={p} />) : <Card>Wala pa akong masasabi.</Card>}
      <HotlineBanner />
    </Screen>
  );
}
