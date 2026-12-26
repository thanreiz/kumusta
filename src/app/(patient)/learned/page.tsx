"use client";

import { useState } from "react";
import { DeleteData } from "@/components/delete-data";
import { Icon } from "@/components/icon";
import { Button, Card, Screen, fieldClass } from "@/components/ui";
import { editPattern, forgetPattern, patterns, type Pattern } from "@/lib/learned";
import { update, useAppState } from "@/lib/store";

function Item({ pattern }: { pattern: Pattern }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Card label="Pattern">
      {draft === null ? (
        <p className="font-semibold wrap-anywhere">{pattern.text}</p>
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
            className={fieldClass}
          />
        </>
      )}
      <p className="text-xs text-muted">From {pattern.count} {pattern.count === 1 ? "check-in" : "check-ins"}</p>
      <div className="mt-1 flex flex-wrap gap-x-2">
        {draft === null ? (
          <Button variant="quiet" className="px-0!" onClick={() => setDraft(pattern.text)}>
            <Icon name="edit" className="size-5" />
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
        <Button variant="quiet" className="px-2!" onClick={() => update((s) => forgetPattern(s, pattern.id))}>
          <Icon name="forget" className="size-5" />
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
    <Screen title="What Kumusta learned" intro="Only you see this. Not your doctor, not the AI.">
      <Card label="If I don't hear from you">
        <fieldset>
          <legend className="mb-1 font-heading text-lg font-extrabold tracking-[-0.02em]">If I don&apos;t hear from you</legend>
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
    </Screen>
  );
}
