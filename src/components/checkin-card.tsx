"use client";

import { useState } from "react";
import { MAX_LINE, promptText, saveCheckin, skipEvent } from "@/lib/checkin";
import type { CalEvent } from "@/lib/events";
import type { Tap } from "@/lib/state";
import { update } from "@/lib/store";
import { muteEvent } from "@/lib/topics";
import { formatWhen } from "@/lib/time";
import { Button, Card, Chip } from "./ui";

const answers: { tap: Tap; label: string }[] = [
  { tap: "good", label: "Good" },
  { tap: "okay", label: "Okay" },
  { tap: "hard", label: "Hard" },
];

export function CheckinCard({ event, onDone }: { event: CalEvent; onDone: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState("");

  return (
    <Card label="Check-in">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">{formatWhen(event.end)}</p>
          <h2 className="text-xl font-semibold">{promptText(event)}</h2>
        </div>
        <button
          type="button"
          aria-label="Laktawan itong check-in"
          className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-btn text-xl text-muted hover:bg-bg"
          onClick={() => {
            update((s) => skipEvent(s, event.id, line));
            onDone("Sige, skip muna.");
          }}
        >
          ✕
        </button>
      </div>
      <div className="mt-4 flex gap-2">
        {answers.map((a) => (
          <Chip
            key={a.tap}
            onClick={() => {
              update((s) => saveCheckin(s, event.id, a.tap, line));
              onDone("Salamat, naka-save na.");
            }}
          >
            {a.label}
          </Chip>
        ))}
      </div>
      {open ? (
        <div className="mt-3">
          <label htmlFor="line" className="text-sm">
            Isang linya, kung gusto mo. I-tap ang sagot sa taas para i-save.
          </label>
          <textarea
            id="line"
            autoFocus
            rows={3}
            maxLength={MAX_LINE}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            className="mt-1 w-full rounded-btn border border-line bg-surface p-2 text-base"
          />
          <p className="text-right text-xs text-muted">
            {line.length}/{MAX_LINE}
          </p>
        </div>
      ) : (
        <Button variant="quiet" className="mt-1 px-0" onClick={() => setOpen(true)}>
          Dagdagan ng isang linya
        </Button>
      )}
      <Button
        variant="quiet"
        className="block px-0 text-xs"
        onClick={() => {
          update((s) => muteEvent(s, event.id, line));
          onDone("Sige, hindi ko na ito babanggitin. Pwede mong ibalik sa Mga note ko.");
        }}
      >
        Huwag na itong banggitin
      </Button>
    </Card>
  );
}
