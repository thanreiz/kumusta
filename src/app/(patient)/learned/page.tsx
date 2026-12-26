"use client";

import { useState } from "react";
import { DeleteData } from "@/components/delete-data";
import { Button, Card, HotlineBanner, Screen } from "@/components/ui";
import { editPattern, forgetPattern, patterns, type Pattern } from "@/lib/learned";
import { update, useAppState } from "@/lib/store";

function Item({ pattern }: { pattern: Pattern }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Card label="Pattern">
      {draft === null ? (
        <p className="font-medium wrap-anywhere">{pattern.text}</p>
      ) : (
        <>
          <label htmlFor={pattern.id} className="sr-only">
            Edit
          </label>
          <textarea
            id={pattern.id}
            autoFocus
            rows={2}
            maxLength={200}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-btn border border-field bg-surface p-2 text-base"
          />
        </>
      )}
      <p className="text-xs text-muted">Based on {pattern.count} check-in(s).</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {draft === null ? (
          <Button variant="secondary" onClick={() => setDraft(pattern.text)}>
            Edit
          </Button>
        ) : (
          <Button
            onClick={() => {
              update((s) => editPattern(s, pattern.id, draft));
              setDraft(null);
            }}
          >
            Save
          </Button>
        )}
        <Button variant="quiet" onClick={() => update((s) => forgetPattern(s, pattern.id))}>
          Forget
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
    <Screen title="What Kumusta learned" intro="Only you can see this. It never goes to your doctor or the AI. Edit or delete anything that is wrong.">
      <Card label="If I don't hear from you">
        <fieldset>
          <legend className="font-semibold">If I don&apos;t hear from you</legend>
          {(
            [
              ["nothing", "Nothing, that's okay"],
              ["hello", "One gentle hello"],
            ] as const
          ).map(([quiet, label]) => (
            <label key={quiet} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="quiet"
                className="size-5 accent-accent"
                checked={(state.quiet ?? "nothing") === quiet}
                onChange={() => update((s) => ({ ...s, quiet }))}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </Card>
      {list.length ? list.map((p) => <Item key={p.id} pattern={p} />) : <Card>Nothing to say yet.</Card>}
      <DeleteData />
      <HotlineBanner />
    </Screen>
  );
}
