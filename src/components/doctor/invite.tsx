"use client";

import Link from "next/link";
import { useState } from "react";
import { encode } from "uqr";
import { Icon } from "@/components/art";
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
        <label className="flex min-w-0 flex-col gap-1 text-left text-sm text-muted">
          Patient email
          <input readOnly value={PATIENT_EMAIL} className="min-h-11 rounded-btn border border-field bg-bg px-3 text-ink" />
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
    <svg role="img" aria-label="QR code for the demo inbox link" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="h-auto w-[260px] max-w-full rounded-btn border border-line bg-white">
      <path d={path} className="fill-ink" />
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
      <div className="flex flex-wrap items-center justify-center gap-6 p-2 md:gap-9 md:p-5">
        <Qr url={url} />
        <div className="flex min-w-0 flex-1 basis-72 flex-col items-start gap-4 text-sm">
          <p className="text-lg leading-relaxed">{"Invitation sent to Ana's demo inbox. No real email was sent. It works once and ends in 24 hours."}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={path} className="inline-flex min-h-11 items-center gap-2 rounded-btn bg-accent px-4 font-medium text-white shadow-soft hover:bg-accent-strong">
              <Icon name="mail" className="size-5" />
              Open demo inbox
            </Link>
            <Button
              variant="secondary"
              className="inline-flex items-center gap-2"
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
              <Icon name="copy" className="size-5" />
              Copy link
            </Button>
            <Button
              variant="quiet"
              className="inline-flex items-center gap-2"
              onClick={async () => {
                if (!(await cancelInvite())) setMessage("Couldn't cancel right now. Please try again.");
              }}
            >
              <Icon name="close" className="size-5" />
              Cancel invite
            </Button>
          </div>
          <p role="status">{message}</p>
          {showUrl ? <p className="w-full select-all break-all">{url}</p> : null}
        </div>
      </div>
    </Card>
  );
}
