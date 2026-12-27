"use client";

import { useState } from "react";
import { DeleteData } from "@/components/delete-data";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { Button, Card, fieldClass } from "@/components/ui";
import { editPattern, forgetPattern, patterns, type Pattern } from "@/lib/learned";
import { update, useAppState } from "@/lib/store";

function Item({ pattern, onForget }: { pattern: Pattern; onForget: () => void }) {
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
        <Button variant="quiet" className="px-2!" onClick={onForget}>
          <Icon name="forget" className="size-5" />
          Forget
        </Button>
      </div>
    </Card>
  );
}

/** How long `.fold` takes to shut. */
const FOLD_MS = 320;

export default function Learned() {
  const state = useAppState();
  // Forgotten at once, and drawn a moment longer while it folds shut.
  const [leaving, setLeaving] = useState<{ pattern: Pattern; at: number }[]>([]);
  if (!state) return null;
  const list = patterns(state)
    .filter((p) => !leaving.some((l) => l.pattern.id === p.id))
    .map((pattern) => ({ pattern, gone: false }));
  for (const l of leaving) list.splice(l.at, 0, { pattern: l.pattern, gone: true });

  const forget = (pattern: Pattern, at: number) => {
    update((s) => forgetPattern(s, pattern.id));
    setLeaving((all) => [...all, { pattern, at }]);
    setTimeout(() => setLeaving((all) => all.filter((l) => l.pattern.id !== pattern.id)), FOLD_MS);
  };

  return (
    // Spaced by margins, not a gap, so a folded card leaves nothing behind.
    <main className="rises mx-auto flex w-full max-w-xl flex-1 flex-col px-5 py-6">
      <header className="mb-5">
        <Heading className="text-2xl">What Kumusta learned</Heading>
        <p className="mt-2 text-muted">Only you see this. Not your doctor, not the AI.</p>
      </header>
      <div className="mb-3">
        <Card label="If I don't hear from you">
          <fieldset>
            <legend className="mb-1 text-lg font-medium tracking-[-0.015em]">If I don&apos;t hear from you</legend>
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
      </div>
      {list.map(({ pattern, gone }, i) => (
        <div key={pattern.id} className="fold" data-open={gone ? undefined : true} inert={gone} aria-hidden={gone || undefined}>
          <div>
            <div className="pb-3">
              <Item pattern={pattern} onForget={() => forget(pattern, i)} />
            </div>
          </div>
        </div>
      ))}
      {list.length ? null : (
        <div className="mb-3">
          <Card>Nothing to say yet.</Card>
        </div>
      )}
      <DeleteData />
    </main>
  );
}
