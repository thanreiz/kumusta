"use client";

import Link from "next/link";
import { useState } from "react";
import { encode } from "uqr";
import { Button, Card } from "@/components/ui";
import { cancelInvite, createInvite } from "@/lib/care";
import { PATIENT_EMAIL } from "@/lib/session-types";

const problems = {
  busy: "Too many invites just now. Please wait a minute and try again.",
  unavailable: "Couldn't create the invite right now. Please try again.",
};

export function InviteForm() {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <div className="no-print flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-sm text-muted">
          Patient email
          <input readOnly value={PATIENT_EMAIL} className="min-h-11 rounded-btn border border-line bg-bg px-3 text-ink" />
        </label>
        <Button
          disabled={sending}
          onClick={async () => {
            setSending(true);
            setProblem("");
            const result = await createInvite();
            setSending(false);
            if (result !== "ok") setProblem(problems[result]);
          }}
        >
          Invite patient
        </Button>
      </div>
      <p role="status" className="text-sm text-danger">
        {problem}
      </p>
    </div>
  );
}

function Qr({ url }: { url: string }) {
  const { data, size } = encode(url, { border: 4 });
  const path = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return (
    <svg role="img" aria-label="QR code for the demo inbox link" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="w-48 max-w-full bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}

/** Give it `key={inviteToken}`, so a new invite starts without old messages. */
export function InviteOpen({ inviteToken }: { inviteToken: string }) {
  const [message, setMessage] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const path = `/inbox#i=${inviteToken}`;
  const url = window.location.origin + path;

  return (
    <Card label="Invitation">
      <div className="flex flex-col items-start gap-3 text-sm">
        <p>{"Invitation sent to Ana's demo inbox. No real email was sent. It works once and ends in 24 hours."}</p>
        <Link href={path} className="inline-flex min-h-11 items-center font-medium text-accent underline">
          Open demo inbox
        </Link>
        <Qr url={url} />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setMessage("Link copied.");
              } catch {
                setMessage("Couldn't copy. Select the link below.");
                setShowUrl(true);
              }
            }}
          >
            Copy link
          </Button>
          <Button
            variant="quiet"
            onClick={async () => {
              if (!(await cancelInvite())) setMessage("Couldn't cancel right now. Please try again.");
            }}
          >
            Cancel invite
          </Button>
        </div>
        <p role="status">{message}</p>
        {showUrl ? <p className="select-all break-all">{url}</p> : null}
      </div>
    </Card>
  );
}
